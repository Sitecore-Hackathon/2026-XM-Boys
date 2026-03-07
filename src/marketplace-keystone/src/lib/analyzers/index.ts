import type { ScanResult, Category, CategoryId, Issue } from "@/types";
import { runAccessibilityAnalysis } from "./accessibility";
import { runReadabilityAnalysis } from "./readability";
import { runPerformanceAnalysis } from "./performance";
import { runBrandReview } from "./brand-review";
import type { BrandReviewCredentials } from "./brand-review";

export type { BrandReviewCredentials };

export interface AnalyzerInput {
    html: string;
    text: string;
    title?: string;
    metaDescription?: string;
    metaKeywords?: string;
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
    page_id: string;
    tenant_id: string;
}

interface AIFinding {
    categoryId: CategoryId;
    severity: "critical" | "warning" | "info";
    title: string;
    context: string;
    contextType: "file" | "code" | "text";
    suggestion?: string;
}

const CATEGORY_META: Record<CategoryId, { label: string; icon: string }> = {
    seo: { label: "SEO Health", icon: "search" },
    accessibility: { label: "Accessibility", icon: "accessibility" },
    readability: { label: "Readability", icon: "book-open" },
    performance: { label: "Performance", icon: "gauge" },
    brand: { label: "Brand Voice", icon: "palette" },
};

/**
 * Runs the OpenAI analysis for SEO + readability quality suggestions.
 * Returns findings grouped into categories.
 */
async function runAIAnalysis(
    input: AnalyzerInput,
    resolvedIssueKeys: Set<string>
): Promise<{ seo: Issue[]; readability: Issue[] }> {
    try {
        const response = await fetch("/api/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input),
        });

        if (!response.ok) {
            throw new Error(`Analysis failed: ${response.statusText}`);
        }

        const data = await response.json();
        const allFindings: AIFinding[] = data.findings || [];

        // Filter resolved issues
        const findings = resolvedIssueKeys.size
            ? allFindings.filter(
                  (f) => !resolvedIssueKeys.has(`${f.categoryId}::${f.title}`)
              )
            : allFindings;

        const seoIssues: Issue[] = [];
        const readabilityIssues: Issue[] = [];

        for (const f of findings) {
            const issue: Issue = {
                id: `${f.categoryId}-ai-${
                    f.categoryId === "seo"
                        ? seoIssues.length
                        : readabilityIssues.length
                }`,
                categoryId: f.categoryId,
                severity: f.severity,
                title: f.title,
                context: f.context,
                contextType: f.contextType,
                suggestion: f.suggestion,
                aiSuggested: true,
                resolved: false,
            };

            if (f.categoryId === "seo") seoIssues.push(issue);
            else if (f.categoryId === "readability")
                readabilityIssues.push(issue);
        }

        return { seo: seoIssues, readability: readabilityIssues };
    } catch (error) {
        console.error("AI analysis failed:", error);
        return { seo: [], readability: [] };
    }
}

/**
 * Runs all analyzers in parallel and merges results into a single ScanResult.
 */
export async function runFullAnalysis(
    input: AnalyzerInput,
    resolvedIssueKeys: Set<string>,
    brandCredentials: BrandReviewCredentials
): Promise<ScanResult> {
    // Run all analyzers in parallel
    const [
        aiResult,
        a11yCategory,
        ruleReadability,
        perfCategory,
        brandCategory,
    ] = await Promise.all([
        runAIAnalysis(input, resolvedIssueKeys),
        Promise.resolve(
            runAccessibilityAnalysis({
                ogImage: input.ogImage,
                title: input.title,
            })
        ),
        Promise.resolve(
            runReadabilityAnalysis({
                title: input.title,
                metaDescription: input.metaDescription,
                ogTitle: input.ogTitle,
                ogDescription: input.ogDescription,
            })
        ),
        Promise.resolve(
            runPerformanceAnalysis({
                ogImage: input.ogImage,
            })
        ),
        runBrandReview(
            {
                title: input.title,
                metaDescription: input.metaDescription,
                metaKeywords: input.metaKeywords,
                ogTitle: input.ogTitle,
                ogDescription: input.ogDescription,
                ogImage: input.ogImage,
            },
            brandCredentials
        ).catch(() => null),
    ]);

    // Build SEO category from AI results
    const seoCategory: Category = {
        id: "seo",
        label: CATEGORY_META.seo.label,
        icon: CATEGORY_META.seo.icon,
        issueCount: aiResult.seo.length,
        issues: aiResult.seo,
    };

    // Filter resolved issues from rule-based results
    const filterResolved = (issues: Issue[]): Issue[] =>
        resolvedIssueKeys.size
            ? issues.filter(
                  (i) => !resolvedIssueKeys.has(`${i.categoryId}::${i.title}`)
              )
            : issues;

    // Merge readability: rule-based + AI quality suggestions
    const mergedReadabilityIssues = filterResolved([
        ...ruleReadability.issues,
        ...aiResult.readability,
    ]);
    // Deduplicate by title similarity
    const seenTitles = new Set<string>();
    const dedupedReadability = mergedReadabilityIssues.filter((issue) => {
        const key = issue.title.toLowerCase();
        if (seenTitles.has(key)) return false;
        seenTitles.add(key);
        return true;
    });

    const readabilityCategory: Category = {
        id: "readability",
        label: CATEGORY_META.readability.label,
        icon: CATEGORY_META.readability.icon,
        issueCount: dedupedReadability.length,
        issues: dedupedReadability,
    };

    // Filter resolved from rule-based categories
    const filteredA11y = filterResolved(a11yCategory.issues);
    const accessibilityCategory: Category = {
        ...a11yCategory,
        issues: filteredA11y,
        issueCount: filteredA11y.length,
    };

    const filteredPerf = filterResolved(perfCategory.issues);
    const performanceCategory: Category = {
        ...perfCategory,
        issues: filteredPerf,
        issueCount: filteredPerf.length,
    };

    const categories: Category[] = [
        seoCategory,
        accessibilityCategory,
        readabilityCategory,
        performanceCategory,
    ];

    // Add brand category if available
    if (brandCategory) {
        const filteredBrand = filterResolved(brandCategory.issues);
        const brand: Category = {
            ...brandCategory,
            issues: filteredBrand,
            issueCount: filteredBrand.length,
        };
        categories.push(brand);
    }

    // Calculate score
    let score = 100;
    for (const cat of categories) {
        for (const issue of cat.issues) {
            if (issue.severity === "critical") score -= 8;
            else if (issue.severity === "warning") score -= 4;
            else score -= 1;
        }
    }
    score = Math.max(0, Math.min(100, score));

    const totalIssues = categories.reduce((sum, c) => sum + c.issueCount, 0);

    let status: "healthy" | "warning" | "critical" = "healthy";
    if (score < 60) status = "critical";
    else if (score < 80) status = "warning";

    return {
        score,
        status,
        categories,
        totalIssues,
        resolvedIssues: 0,
        lastScanAt: "just now",
    };
}

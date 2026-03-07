import type { ScanResult, Category, CategoryId, Issue } from "@/types";

export interface AnalyzerInput {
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
};

/**
 * Runs the OpenAI analysis for all categories.
 * Returns findings grouped by category.
 */
async function runAIAnalysis(
    input: AnalyzerInput,
    resolvedIssueKeys: Set<string>
): Promise<Record<CategoryId, Issue[]>> {
    const result: Record<CategoryId, Issue[]> = {
        seo: [],
        accessibility: [],
        readability: [],
        performance: [],
    };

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

        const counters: Record<string, number> = {};

        for (const f of findings) {
            if (!result[f.categoryId]) continue;

            const key = f.categoryId;
            counters[key] = (counters[key] || 0) + 1;

            const issue: Issue = {
                id: `${f.categoryId}-ai-${counters[key] - 1}`,
                categoryId: f.categoryId,
                severity: f.severity,
                title: f.title,
                context: f.context,
                contextType: f.contextType,
                suggestion: f.suggestion,
                aiSuggested: true,
                resolved: false,
            };

            result[f.categoryId].push(issue);
        }

        return result;
    } catch (error) {
        console.error("AI analysis failed:", error);
        return result;
    }
}

/**
 * Runs all analysis via OpenAI and merges results into a single ScanResult.
 */
export async function runFullAnalysis(
    input: AnalyzerInput,
    resolvedIssueKeys: Set<string>
): Promise<ScanResult> {
    const aiResult = await runAIAnalysis(input, resolvedIssueKeys);

    const categories: Category[] = (
        Object.keys(CATEGORY_META) as CategoryId[]
    ).map((id) => ({
        id,
        label: CATEGORY_META[id].label,
        icon: CATEGORY_META[id].icon,
        issueCount: aiResult[id].length,
        issues: aiResult[id],
    }));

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

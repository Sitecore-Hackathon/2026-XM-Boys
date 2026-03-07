import type { ClientSDK } from "@sitecore-marketplace-sdk/client";
import type {
    BrandGuidanceFieldRecommendation,
    BrandGuidanceRecommendation,
    Category,
    CategoryId,
    Issue,
    ScanResult,
} from "@/types";

export interface AnalyzerInput {
    title?: string;
    metaDescription?: string;
    metaKeywords?: string;
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
    brandKitId?: string | null;
    page_id: string;
    tenant_id: string;
}

interface AnalysisDependencies {
    client?: ClientSDK | null;
    sitecoreContextId?: string;
}

interface AIFinding {
    categoryId: CategoryId;
    severity: "critical" | "warning" | "info";
    title: string;
    context: string;
    contextType: "file" | "code" | "text";
    suggestion?: string;
}

interface BrandSectionReview {
    sectionId: string;
    score: number;
    reason: string;
    suggestion: string;
    fields: BrandGuidanceFieldRecommendation[];
}

interface BrandReviewResponse {
    reviews?: BrandSectionReview[];
}

const HARDCODED_BRAND_KIT_ID = "42cb499b-8b69-4fc9-b531-7a0f8baa2e46";

const BRAND_RECOMMENDATION_TITLES = [
    {
        title: "Digital Mandatories and Inclusion",
        patterns: [
            "digital mandatories",
            "digital inclusion",
            "accessibility",
            "diversity",
            "sustainability",
        ],
    },
    {
        title: "Brand Purpose and Benefits",
        patterns: [
            "brand purpose",
            "brand context",
            "brand benefits",
            "brand values",
            "brand essence",
            "belief system",
            "ambition",
            "long-term objectives",
            "consumer benefits",
            "broader consumer base",
        ],
    },
    {
        title: "Do's and Don'ts",
        patterns: ["dos and dont", "do's and don'ts", "don'ts guidelines"],
    },
    {
        title: "Tone of Voice",
        patterns: ["tone of voice", "brand personality", "tone is"],
    },
    {
        title: "Checklist Alignment",
        patterns: ["checklist"],
    },
    {
        title: "Grammar and Style",
        patterns: ["grammar", "style guidelines", "regional variances"],
    },
    {
        title: "Image Style",
        patterns: ["image style", "image guidelines", "imagery"],
    },
    {
        title: "Visual Guidelines",
        patterns: [
            "visual guidelines",
            "visual guidance",
            "logo",
            "color palettes",
            "brand visual standards",
        ],
    },
];

const CATEGORY_META: Record<CategoryId, { label: string; icon: string }> = {
    seo: { label: "SEO Health", icon: "search" },
    brandVoice: { label: "Brand Voice", icon: "palette" },
    accessibility: { label: "Accessibility", icon: "accessibility" },
    readability: { label: "Readability", icon: "book-open" },
    performance: { label: "Performance", icon: "gauge" },
};

const BRAND_VOICE_SCORE_PENALTIES: Record<Issue["severity"], number> = {
    critical: 2,
    warning: 1,
    info: 0,
};

const BRAND_VOICE_MAX_PENALTY = 6;

function filterResolvedIssues(
    issues: Issue[],
    resolvedIssueKeys: Set<string>
): Issue[] {
    if (!resolvedIssueKeys.size) {
        return issues;
    }

    return issues.filter(
        (issue) => !resolvedIssueKeys.has(`${issue.categoryId}::${issue.title}`)
    );
}

function getBrandGuidelinesSeverity(score: number): Issue["severity"] {
    if (score <= 2) return "critical";
    if (score === 3) return "warning";
    return "info";
}

function getBrandRecommendationTitle(
    review: BrandSectionReview,
    index: number
): string {
    const searchableText = [
        review.reason,
        review.suggestion,
        ...review.fields.flatMap((field) => [field.reason, field.suggestion]),
    ]
        .join(" ")
        .toLowerCase();

    for (const recommendation of BRAND_RECOMMENDATION_TITLES) {
        if (
            recommendation.patterns.some((pattern) =>
                searchableText.includes(pattern)
            )
        ) {
            return recommendation.title;
        }
    }

    return `Brand Recommendation ${index + 1}`;
}

function buildBrandGuidanceRecommendation(
    review: BrandSectionReview
): BrandGuidanceRecommendation {
    return {
        sectionId: review.sectionId,
        score: review.score,
        reason: review.reason,
        suggestion: review.suggestion,
        fieldRecommendations: [...review.fields].sort(
            (left, right) => left.score - right.score
        ),
    };
}

function createBrandGuidelinesUnavailableIssue(message: string): Issue {
    return {
        id: "brand-guidelines-unavailable",
        categoryId: "brandVoice",
        severity: "warning",
        title: "Brand Voice Unavailable",
        context: message,
        contextType: "text",
        suggestion:
            "Check the Sitecore Brand Review integration and run the scan again.",
        resolved: false,
    };
}

function buildBrandReviewInput(input: AnalyzerInput): Record<string, string> {
    const textSections = [
        ["Meta Title", input.title],
        ["Meta Description", input.metaDescription],
        ["Meta Keywords", input.metaKeywords],
        ["OG Title", input.ogTitle],
        ["OG Description", input.ogDescription],
        ["OG Image", input.ogImage],
    ]
        .filter(([, value]) => Boolean(value))
        .map(([label, value]) => `${label}: ${value}`);

    return {
        text:
            textSections.join("\n") ||
            "No page metadata was available for brand review.",
        metaTitle: input.title ?? "",
        metaDescription: input.metaDescription ?? "",
        metaKeywords: input.metaKeywords ?? "",
        ogTitle: input.ogTitle ?? "",
        ogDescription: input.ogDescription ?? "",
        ogImage: input.ogImage ?? "",
    };
}

function getErrorMessage(error: unknown): string {
    if (error instanceof Error && error.message) {
        return error.message;
    }

    if (typeof error === "string" && error.trim()) {
        return error;
    }

    if (
        error &&
        typeof error === "object" &&
        "detail" in error &&
        Array.isArray(error.detail)
    ) {
        return error.detail
            .map((detail) =>
                typeof detail?.msg === "string" ? detail.msg : null
            )
            .filter((message): message is string => Boolean(message))
            .join(", ");
    }

    return "Brand review could not be completed for this page.";
}

function parseBrandReviewResponse(
    rawData: unknown,
    status: number
): BrandReviewResponse {
    const normalizeBrandReviewResponse = (
        parsedData: unknown
    ): BrandReviewResponse => {
        if (Array.isArray(parsedData)) {
            return { reviews: parsedData as BrandSectionReview[] };
        }

        if (parsedData && typeof parsedData === "object") {
            if (
                "reviews" in parsedData &&
                Array.isArray(
                    (parsedData as BrandReviewResponse).reviews
                )
            ) {
                return parsedData as BrandReviewResponse;
            }

            if (
                "data" in parsedData &&
                Array.isArray(
                    (parsedData as { data?: unknown }).data
                )
            ) {
                return {
                    reviews: (parsedData as { data: BrandSectionReview[] }).data,
                };
            }
        }

        throw new Error(
            "Brand Voice service returned an unexpected payload shape."
        );
    };

    if (typeof rawData === "string") {
        const trimmed = rawData.trim();

        if (!trimmed) {
            if (status === 204) {
                return { reviews: [] };
            }

            throw new Error("Brand Voice service returned an empty response.");
        }

        try {
            return normalizeBrandReviewResponse(JSON.parse(trimmed));
        } catch {
            throw new Error(
                `Brand Voice service returned a non-JSON response: ${trimmed.slice(
                    0,
                    200
                )}`
            );
        }
    }

    if (rawData && typeof rawData === "object") {
        return normalizeBrandReviewResponse(rawData);
    }

    throw new Error("Brand Voice service returned no usable data.");
}

async function runBrandGuidelinesAnalysis(
    input: AnalyzerInput,
    resolvedIssueKeys: Set<string>,
    dependencies: AnalysisDependencies
): Promise<Issue[]> {
    const brandKitId = HARDCODED_BRAND_KIT_ID;

    if (!dependencies.client || !dependencies.sitecoreContextId) {
        return filterResolvedIssues(
            [
                createBrandGuidelinesUnavailableIssue(
                    "The Sitecore context required for brand review is unavailable."
                ),
            ],
            resolvedIssueKeys
        );
    }

    try {
        const response = await dependencies.client.mutate(
            "ai.skills.generateBrandReview",
            {
                params: {
                    parseAs: "text",
                    query: {
                        sitecoreContextId: dependencies.sitecoreContextId,
                    },
                    body: {
                        brandkitId: brandKitId,
                        input: buildBrandReviewInput(input),
                    },
                },
            }
        );

        if ("error" in response && response.error) {
            throw response.error;
        }

        const data = parseBrandReviewResponse(
            response.data,
            response.response.status
        );
        const issues = (data?.reviews ?? []).map((review, index) => ({
            id: `brand-guidelines-${index}`,
            categoryId: "brandVoice" as const,
            severity: getBrandGuidelinesSeverity(review.score),
            title: getBrandRecommendationTitle(review, index),
            context: review.reason,
            contextType: "text" as const,
            suggestion: review.suggestion,
            aiSuggested: true,
            brandGuidance: buildBrandGuidanceRecommendation(review),
            resolved: false,
        }));

        return filterResolvedIssues(issues, resolvedIssueKeys);
    } catch (error) {
        console.error("Brand guidelines analysis failed:", error);

        return filterResolvedIssues(
            [createBrandGuidelinesUnavailableIssue(getErrorMessage(error))],
            resolvedIssueKeys
        );
    }
}

async function runAIAnalysis(
    input: AnalyzerInput,
    resolvedIssueKeys: Set<string>
): Promise<Record<CategoryId, Issue[]>> {
    const result: Record<CategoryId, Issue[]> = {
        seo: [],
        brandVoice: [],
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
        const findings = filterResolvedIssues(
            allFindings.map((finding, index) => ({
                id: `${finding.categoryId}-ai-${index}`,
                categoryId: finding.categoryId,
                severity: finding.severity,
                title: finding.title,
                context: finding.context,
                contextType: finding.contextType,
                suggestion: finding.suggestion,
                aiSuggested: true,
                resolved: false,
            })),
            resolvedIssueKeys
        );

        const counters: Record<string, number> = {};

        for (const issue of findings) {
            if (!result[issue.categoryId]) continue;

            const key = issue.categoryId;
            counters[key] = (counters[key] || 0) + 1;
            result[issue.categoryId].push({
                ...issue,
                id: `${issue.categoryId}-ai-${counters[key] - 1}`,
            });
        }

        return result;
    } catch (error) {
        console.error("AI analysis failed:", error);
        return result;
    }
}

export async function runFullAnalysis(
    input: AnalyzerInput,
    resolvedIssueKeys: Set<string>,
    dependencies: AnalysisDependencies = {}
): Promise<ScanResult> {
    const [aiResult, brandVoiceIssues] = await Promise.all([
        runAIAnalysis(input, resolvedIssueKeys),
        runBrandGuidelinesAnalysis(input, resolvedIssueKeys, dependencies),
    ]);

    const categoryIssues: Record<CategoryId, Issue[]> = {
        ...aiResult,
        brandVoice: brandVoiceIssues,
    };

    const categories: Category[] = (
        Object.keys(CATEGORY_META) as CategoryId[]
    ).map((id) => ({
        id,
        label: CATEGORY_META[id].label,
        icon: CATEGORY_META[id].icon,
        issueCount: categoryIssues[id].length,
        issues: categoryIssues[id],
    }));

    let score = 100;
    let brandVoicePenalty = 0;
    for (const category of categories) {
        for (const issue of category.issues) {
            if (category.id === "brandVoice") {
                brandVoicePenalty += BRAND_VOICE_SCORE_PENALTIES[issue.severity];
                continue;
            }

            if (issue.severity === "critical") score -= 8;
            else if (issue.severity === "warning") score -= 4;
            else score -= 1;
        }
    }
    score -= Math.min(brandVoicePenalty, BRAND_VOICE_MAX_PENALTY);
    score = Math.round(score);
    score = Math.max(0, Math.min(100, score));

    const totalIssues = categories.reduce(
        (sum, category) => sum + category.issueCount,
        0
    );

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

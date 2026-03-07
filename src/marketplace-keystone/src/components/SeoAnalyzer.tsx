"use client";

import { useSitecoreContext } from "@/context/SitecoreContext";
import { useMarketplaceClient } from "@/hooks/useMarketplaceClient";
import { runAIAnalysis } from "@/lib/analyzers";
import type { AnalyzerInput } from "@/lib/analyzers";
import type { ScanResult, CategoryId, ViewState, Issue } from "@/types";
import { useEffect, useState, useCallback, useRef } from "react";
import { AuditPanel } from "./seo/audit-panel";
import { IssueDetail } from "./seo/issue-detail";
import { Field } from "@sitecore-content-sdk/core/layout";

type MetadataFields = {
    metaTitle?: Field<string> | null;
    metaDescription?: Field<string> | null;
    metaKeywords?: Field<string> | null;
    ogTitle?: Field<string> | null;
    ogDescription?: Field<string> | null;
    ogImage?: Field<string> | null;
};

const getFieldValue = (field?: Field<string> | null) =>
    typeof field?.value === "string" ? field.value.trim() : "";

// Maps issue title keywords to Sitecore field names
function getSitecoreFieldName(issue: Issue): string | null {
    const title = issue.title.toLowerCase();

    if (title.includes("og") && title.includes("description"))
        return "ogDescription";
    if (title.includes("og") && title.includes("title")) return "ogTitle";
    if (title.includes("og") && title.includes("image")) return "ogImage";
    if (title.includes("meta description") || title.includes("description"))
        return "metadataDescription";
    if (title.includes("keyword")) return "metadataKeywords";
    if (title.includes("title")) return "metadataTitle";

    return null;
}

const SeoAnalyzer = () => {
    const { client } = useMarketplaceClient();
    const sitecoreContext = useSitecoreContext();

    const [view, setView] = useState<ViewState>("overview");
    const [activeCategoryId, setActiveCategoryId] =
        useState<CategoryId | null>(null);
    const [scanResult, setScanResult] = useState<ScanResult | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const [applyingFixId, setApplyingFixId] = useState<string | null>(null);

    // Store current field values for AI fix context
    const currentFieldValues = useRef<Record<string, string>>({});

    const fetchAndScan = useCallback(() => {
        if (!client) return;

        setIsScanning(true);

        const sitecoreContextId = sitecoreContext.appContext
            ?.resourceAccess?.[0]?.context.preview as string;

        client
            .mutate("xmc.preview.graphql", {
                params: {
                    query: {
                        sitecoreContextId,
                    },
                    body: {
                        variables: {
                            language:
                                sitecoreContext.pagesContext?.pageInfo?.language,
                            path: sitecoreContext.pagesContext?.pageInfo?.id,
                        },
                        query: `
              query GetItem($language: String!, $path: String!) {
                item(path: $path, language:$language) {
                  metaTitle: field(name: "metadataTitle") {
                    value
                  }
                  metaDescription: field(name: "metadataDescription") {
                    value
                  }
                  metaKeywords: field(name: "metadataKeywords") {
                    value
                  }
                  ogTitle: field(name: "ogTitle") {
                    value
                  }
                  ogDescription: field(name: "ogDescription") {
                    value
                  }
                  ogImage: field(name: "ogImage") {
                    value
                  }
                }
              }
            `,
                    },
                },
            })
            .then(async (data) => {
                const metadataFields = data.data?.data
                    ?.item as unknown as MetadataFields;

                const input: AnalyzerInput = {
                    html: "",
                    text: "",
                    title: getFieldValue(metadataFields?.metaTitle),
                    metaDescription: getFieldValue(
                        metadataFields?.metaDescription
                    ),
                    metaKeywords: getFieldValue(metadataFields?.metaKeywords),
                    ogTitle: getFieldValue(metadataFields?.ogTitle),
                    ogDescription: getFieldValue(
                        metadataFields?.ogDescription
                    ),
                    ogImage: getFieldValue(metadataFields?.ogImage),
                };

                // Store for AI fix context
                currentFieldValues.current = {
                    metaTitle: input.title || "",
                    metaDescription: input.metaDescription || "",
                    metaKeywords: input.metaKeywords || "",
                    ogTitle: input.ogTitle || "",
                    ogDescription: input.ogDescription || "",
                    ogImage: input.ogImage || "",
                };

                const result = await runAIAnalysis(input);
                setScanResult(result);
            })
            .catch((error) => {
                console.error("SEO scan failed:", error);
            })
            .finally(() => {
                setIsScanning(false);
            });
    }, [client, sitecoreContext]);

    // Auto-scan on mount
    useEffect(() => {
        if (client && !scanResult) {
            fetchAndScan();
        }
    }, [client, scanResult, fetchAndScan]);

    const handleNavigateToDetail = useCallback((categoryId: CategoryId) => {
        setActiveCategoryId(categoryId);
        setView("detail");
    }, []);

    const handleBack = useCallback(() => {
        setView("overview");
        setActiveCategoryId(null);
    }, []);

    const writeFieldToSitecore = useCallback(
        async (fieldName: string, value: string) => {
            if (!client) return;

            const sitecoreContextId = sitecoreContext.appContext
                ?.resourceAccess?.[0]?.context.preview as string;

            await client.mutate("xmc.authoring.graphql", {
                params: {
                    query: {
                        sitecoreContextId,
                    },
                    body: {
                        variables: {
                            path: sitecoreContext.pagesContext?.pageInfo?.id,
                            language:
                                sitecoreContext.pagesContext?.pageInfo?.language,
                            fieldName,
                            value,
                        },
                        query: `
              mutation UpdateField($path: String!, $language: String!, $fieldName: String!, $value: String!) {
                updateItem(
                  input: {
                    path: $path
                    language: $language
                    fields: [{ name: $fieldName, value: $value }]
                  }
                ) {
                  item {
                    path
                  }
                }
              }
            `,
                    },
                },
            });
        },
        [client, sitecoreContext]
    );

    const markIssueResolved = useCallback(
        (issueId: string, method: string) => {
            setScanResult((prev) => {
                if (!prev) return prev;
                const newCategories = prev.categories.map((cat) => ({
                    ...cat,
                    issues: cat.issues.map((issue) =>
                        issue.id === issueId
                            ? { ...issue, resolved: true, resolvedMethod: method }
                            : issue
                    ),
                    issueCount: cat.issues.filter(
                        (i) => !i.resolved && i.id !== issueId
                    ).length,
                }));
                return {
                    ...prev,
                    categories: newCategories,
                    resolvedIssues: prev.resolvedIssues + 1,
                };
            });
        },
        []
    );

    const handleApply = useCallback(
        async (issueId: string) => {
            if (!scanResult) return;

            // Find the issue
            let targetIssue: Issue | undefined;
            for (const cat of scanResult.categories) {
                targetIssue = cat.issues.find((i) => i.id === issueId);
                if (targetIssue) break;
            }
            if (!targetIssue) return;

            const fieldName = getSitecoreFieldName(targetIssue);

            // If no field mapping, just mark as acknowledged
            if (!fieldName) {
                markIssueResolved(issueId, "Acknowledged");
                return;
            }

            setApplyingFixId(issueId);

            try {
                // Step 1: Ask AI to generate a fix value
                const response = await fetch("/api/ai-fix", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        issueTitle: targetIssue.title,
                        issueContext: targetIssue.context,
                        categoryId: targetIssue.categoryId,
                        suggestion: targetIssue.suggestion,
                        currentFieldValues: currentFieldValues.current,
                    }),
                });

                const data = await response.json();
                if (!data.fixValue) {
                    markIssueResolved(issueId, "Acknowledged (no fix generated)");
                    return;
                }

                // Step 2: Write the fix to Sitecore
                await writeFieldToSitecore(fieldName, data.fixValue);

                // Step 3: Update local field values
                currentFieldValues.current[fieldName] = data.fixValue;

                markIssueResolved(issueId, `Fixed: ${data.fixValue}`);
            } catch (error) {
                console.error("Apply fix failed:", error);
                markIssueResolved(issueId, "Fix failed — acknowledged");
            } finally {
                setApplyingFixId(null);
            }
        },
        [scanResult, markIssueResolved, writeFieldToSitecore]
    );

    const handleIgnore = useCallback(
        (issueId: string) => {
            markIssueResolved(issueId, "Ignored");
        },
        [markIssueResolved]
    );

    const handleUndo = useCallback((issueId: string) => {
        setScanResult((prev) => {
            if (!prev) return prev;
            const newCategories = prev.categories.map((cat) => ({
                ...cat,
                issues: cat.issues.map((issue) =>
                    issue.id === issueId
                        ? {
                              ...issue,
                              resolved: false,
                              resolvedMethod: undefined,
                          }
                        : issue
                ),
                issueCount:
                    cat.issues.filter((i) => !i.resolved).length +
                    (cat.issues.some((i) => i.id === issueId) ? 1 : 0),
            }));
            return {
                ...prev,
                categories: newCategories,
                resolvedIssues: prev.resolvedIssues - 1,
            };
        });
    }, []);

    // Loading state
    if (!scanResult) {
        return (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-white p-8">
                <div className="flex size-8 items-center justify-center rounded-sm bg-ks-primary shadow-sm">
                    <span className="text-[12px] font-bold text-white">K</span>
                </div>
                <span className="text-sm font-bold text-ks-text">
                    KEYSTONE
                </span>
                <span className="text-[12px] text-ks-muted">
                    {isScanning
                        ? "Analyzing page..."
                        : "Waiting for connection..."}
                </span>
            </div>
        );
    }

    const activeCategory = activeCategoryId
        ? scanResult.categories.find((c) => c.id === activeCategoryId)
        : null;

    if (view === "detail" && activeCategory) {
        return (
            <IssueDetail
                category={activeCategory}
                onBack={handleBack}
                onApply={handleApply}
                onIgnore={handleIgnore}
                onUndo={handleUndo}
                applyingFixId={applyingFixId}
            />
        );
    }

    return (
        <AuditPanel
            scanResult={scanResult}
            onNavigateToDetail={handleNavigateToDetail}
            onRunScan={fetchAndScan}
            isScanning={isScanning}
        />
    );
};

export default SeoAnalyzer;

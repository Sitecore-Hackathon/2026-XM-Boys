"use client";

import { useSitecoreContext } from "@/context/SitecoreContext";
import { useMarketplaceClient } from "@/hooks/useMarketplaceClient";
import { runFullAnalysis } from "@/lib/analyzers";
import type { AnalyzerInput } from "@/lib/analyzers";
import type { ScanResult, CategoryId, ViewState, Issue } from "@/types";
import { useEffect, useState, useCallback, useRef } from "react";
import { AuditPanel } from "./seo/audit-panel";
import { IssueDetail } from "./seo/issue-detail";
import { Spinner } from "@/components/ui/spinner";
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

    const pageTitle = sitecoreContext.pagesContext?.pageInfo?.displayName;

    const [view, setView] = useState<ViewState>("overview");
    const [activeCategoryId, setActiveCategoryId] = useState<CategoryId | null>(
        null
    );
    const [scanResult, setScanResult] = useState<ScanResult | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const [applyingFixId, setApplyingFixId] = useState<string | null>(null);

    // Guard against concurrent scans triggered by context changes mid-scan
    const isScanningRef = useRef(false);

    // Store current field values for AI fix context
    const currentFieldValues = useRef<Record<string, string>>({});

    // Track resolved issues across re-scans (keyed by "categoryId::title")
    const resolvedIssueKeys = useRef<Set<string>>(new Set());

    // Track the current page ID to detect page changes
    const currentPageId = sitecoreContext.pagesContext?.pageInfo?.id;
    const previousPageId = useRef<string | undefined>(currentPageId);

    // Reset state when the user navigates to a different page
    useEffect(() => {
        if (currentPageId && currentPageId !== previousPageId.current) {
            previousPageId.current = currentPageId;
            currentFieldValues.current = {};
            resolvedIssueKeys.current.clear();
            setScanResult(null);
            setView("overview");
            setActiveCategoryId(null);
        }
    }, [currentPageId]);

    const fetchAndScan = useCallback(() => {
        if (!client || isScanningRef.current) return;

        isScanningRef.current = true;
        setIsScanning(true);

        const sitecoreContextId = sitecoreContext.appContext
            ?.resourceAccess?.[0]?.context.preview as string;

        // Fetch metadata and all item fields via preview GraphQL
        client
            .mutate("xmc.preview.graphql", {
                params: {
                    query: {
                        sitecoreContextId,
                    },
                    body: {
                        variables: {
                            language:
                                sitecoreContext.pagesContext?.pageInfo
                                    ?.language,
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

                // Fetch values from preview, then overlay any local fixes
                const fetched = {
                    metaTitle: getFieldValue(metadataFields?.metaTitle),
                    metaDescription: getFieldValue(
                        metadataFields?.metaDescription
                    ),
                    metaKeywords: getFieldValue(metadataFields?.metaKeywords),
                    ogTitle: getFieldValue(metadataFields?.ogTitle),
                    ogDescription: getFieldValue(metadataFields?.ogDescription),
                    ogImage: getFieldValue(metadataFields?.ogImage),
                };

                // Merge: local fixes take precedence over stale preview data
                const merged = { ...fetched };
                const localFixes = currentFieldValues.current;
                if (localFixes.metaTitle)
                    merged.metaTitle = localFixes.metaTitle;
                if (localFixes.metaDescription)
                    merged.metaDescription = localFixes.metaDescription;
                if (localFixes.metaKeywords)
                    merged.metaKeywords = localFixes.metaKeywords;
                if (localFixes.ogTitle) merged.ogTitle = localFixes.ogTitle;
                if (localFixes.ogDescription)
                    merged.ogDescription = localFixes.ogDescription;
                if (localFixes.ogImage) merged.ogImage = localFixes.ogImage;

                const input: AnalyzerInput = {
                    page_id: sitecoreContext.pagesContext?.pageInfo?.id ?? "",
                    tenant_id:
                        sitecoreContext.appContext?.resourceAccess?.[0]
                            ?.tenantId ?? "",
                    title: merged.metaTitle,
                    metaDescription: merged.metaDescription,
                    metaKeywords: merged.metaKeywords,
                    ogTitle: merged.ogTitle,
                    ogDescription: merged.ogDescription,
                    ogImage: merged.ogImage,
                };
                console.log(
                    "brandkitId",
                    sitecoreContext.appContext?.brandKitId
                );
                client
                    ?.mutate("ai.skills.generateBrandReview", {
                        params: {
                            query: {
                                sitecoreContextId,
                            },
                            body: {
                                brandkitId:
                                    "42cb499b-8b69-4fc9-b531-7a0f8baa2e46",
                                input: {
                                    text:
                                        "Help me to review SEO Best Practices for the following metadata properties: " +
                                        JSON.stringify(input),
                                },
                            },
                        },
                    })
                    .then((data) => {
                        console.log("generated brand review", data);
                        Promise.resolve(data.response.text()).then((text) => {
                            console.log("generated brand review", text);
                        });
                    });

                // Update stored values with the merged result
                currentFieldValues.current = { ...merged };

                // Run all analysis via OpenAI
                const result = await runFullAnalysis(
                    input,
                    resolvedIssueKeys.current
                );

                setScanResult(result);
            })
            .catch((error) => {
                console.error("SEO scan failed:", error);
            })
            .finally(() => {
                isScanningRef.current = false;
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
                                sitecoreContext.pagesContext?.pageInfo
                                    ?.language,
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

    const markIssueResolved = useCallback((issueId: string, method: string) => {
        setScanResult((prev) => {
            if (!prev) return prev;

            // Track resolved issue key so re-scans skip it
            for (const cat of prev.categories) {
                const issue = cat.issues.find((i) => i.id === issueId);
                if (issue) {
                    resolvedIssueKeys.current.add(
                        `${issue.categoryId}::${issue.title}`
                    );
                    break;
                }
            }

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
    }, []);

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
                        page_id:
                            sitecoreContext.pagesContext?.pageInfo?.id ?? "",
                        tenant_id:
                            sitecoreContext.appContext?.resourceAccess?.[0]
                                ?.tenantId ?? "",
                    }),
                });

                const data = await response.json();
                if (!data.fixValue) {
                    markIssueResolved(
                        issueId,
                        "Acknowledged (no fix generated)"
                    );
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
        [scanResult, markIssueResolved, writeFieldToSitecore, sitecoreContext]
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

            // Remove from resolved keys so re-scans can flag it again
            for (const cat of prev.categories) {
                const issue = cat.issues.find((i) => i.id === issueId);
                if (issue) {
                    resolvedIssueKeys.current.delete(
                        `${issue.categoryId}::${issue.title}`
                    );
                    break;
                }
            }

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
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-background p-8">
                <img
                    src="/keystone-logo.png"
                    alt="Keystone"
                    className="size-8"
                />
                <span className="text-sm font-bold text-foreground">
                    KEYSTONE - {pageTitle}
                </span>
                <Spinner className="size-5" />
                <span className="text-[12px] text-muted-foreground">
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

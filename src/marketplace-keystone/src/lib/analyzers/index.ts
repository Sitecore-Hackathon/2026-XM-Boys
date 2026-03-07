import type { ScanResult, Category, CategoryId, Issue } from "@/types";

export interface AnalyzerInput {
  html: string;
  text: string;
  title?: string;
  metaDescription?: string;
  metaKeywords?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
}

interface AIFinding {
  categoryId: CategoryId;
  severity: "critical" | "warning" | "info";
  title: string;
  context: string;
  contextType: "file" | "code" | "text";
  suggestion?: string;
}

const CATEGORY_META: Record<
  CategoryId,
  { label: string; icon: string }
> = {
  seo: { label: "SEO Health", icon: "search" },
  accessibility: { label: "Accessibility", icon: "accessibility" },
  readability: { label: "Readability", icon: "book-open" },
  performance: { label: "Performance", icon: "gauge" },
};

const ALL_CATEGORIES: CategoryId[] = [
  "seo",
  "accessibility",
  "readability",
  "performance",
];

export async function runAIAnalysis(
  input: AnalyzerInput,
  resolvedIssueKeys?: Set<string>,
): Promise<ScanResult> {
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

  // Filter out issues that were already resolved/fixed in this session
  const findings = resolvedIssueKeys?.size
    ? allFindings.filter(
        (f) => !resolvedIssueKeys.has(`${f.categoryId}::${f.title}`)
      )
    : allFindings;

  // Group by category
  const categoryMap = new Map<CategoryId, AIFinding[]>();
  for (const finding of findings) {
    if (!ALL_CATEGORIES.includes(finding.categoryId)) continue;
    const existing = categoryMap.get(finding.categoryId) || [];
    existing.push(finding);
    categoryMap.set(finding.categoryId, existing);
  }

  const categories: Category[] = ALL_CATEGORIES.map((catId) => {
    const catFindings = categoryMap.get(catId) || [];
    const issues: Issue[] = catFindings.map((f, i) => ({
      id: `${f.categoryId}-${i}`,
      categoryId: f.categoryId,
      severity: f.severity,
      title: f.title,
      context: f.context,
      contextType: f.contextType,
      suggestion: f.suggestion,
      aiSuggested: true,
      resolved: false,
    }));

    const meta = CATEGORY_META[catId];
    return {
      id: catId,
      label: meta.label,
      icon: meta.icon,
      issueCount: issues.length,
      issues,
    };
  });

  const totalIssues = categories.reduce((sum, c) => sum + c.issueCount, 0);

  let score = 100;
  for (const cat of categories) {
    for (const issue of cat.issues) {
      if (issue.severity === "critical") score -= 8;
      else if (issue.severity === "warning") score -= 4;
      else score -= 1;
    }
  }
  score = Math.max(0, Math.min(100, score));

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

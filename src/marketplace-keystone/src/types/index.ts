export type Severity = "critical" | "warning" | "info";

export type CategoryId =
  | "seo"
  | "accessibility"
  | "readability"
  | "performance"
  | "brand";

export interface Issue {
  id: string;
  categoryId: CategoryId;
  severity: Severity;
  title: string;
  context: string;
  contextType: "file" | "code" | "text";
  suggestion?: string;
  aiSuggested?: boolean;
  originalText?: string;
  replacementText?: string;
  resolved: boolean;
  resolvedMethod?: string;
}

export interface Category {
  id: CategoryId;
  label: string;
  icon: string;
  issueCount: number;
  issues: Issue[];
}

export interface ScanResult {
  score: number;
  status: "healthy" | "warning" | "critical";
  categories: Category[];
  totalIssues: number;
  resolvedIssues: number;
  lastScanAt: string;
}

export type ViewState = "overview" | "detail";

export interface InspectorContext {
  categoryId: CategoryId;
  categoryLabel: string;
}

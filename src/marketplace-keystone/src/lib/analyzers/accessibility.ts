import type { Category, Issue } from "@/types";

interface AccessibilityInput {
  ogImage?: string;
  title?: string;
}

export function runAccessibilityAnalysis(input: AccessibilityInput): Category {
  const issues: Issue[] = [];
  let idx = 0;

  function addIssue(
    severity: "critical" | "warning" | "info",
    title: string,
    context: string,
    suggestion: string
  ) {
    issues.push({
      id: `accessibility-${idx++}`,
      categoryId: "accessibility",
      severity,
      title,
      context,
      contextType: "text",
      suggestion,
      aiSuggested: false,
      resolved: false,
    });
  }

  if (!input.ogImage) {
    addIssue(
      "warning",
      "OG Image Missing for Screen Readers",
      "No Open Graph image is set. Assistive technologies and social media readers rely on OG metadata.",
      "Add an Open Graph image with descriptive content. Ensure the image conveys the page's topic."
    );
  }

  if (!input.title) {
    addIssue(
      "critical",
      "Page Title Missing",
      "No page title is set. Screen readers announce the page title to help users identify the page.",
      "Add a descriptive page title that clearly identifies the page content."
    );
  }

  return {
    id: "accessibility",
    label: "Accessibility",
    icon: "accessibility",
    issueCount: issues.length,
    issues,
  };
}

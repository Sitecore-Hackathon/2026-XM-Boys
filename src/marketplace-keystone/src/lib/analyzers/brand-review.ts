import type { Category, Issue, Severity } from "@/types";

interface BrandReviewInput {
  title?: string;
  metaDescription?: string;
  metaKeywords?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
}

interface FieldReview {
  fieldId: string;
  score: number;
  reason: string;
  suggestion: string;
}

interface SectionReview {
  sectionId: string;
  score: number;
  reason: string;
  suggestion: string;
  fields: FieldReview[];
}

interface BrandReviewResponse {
  data: {
    reviews: SectionReview[];
  };
}

function scoreToSeverity(score: number): Severity {
  if (score <= 2) return "critical";
  if (score <= 3) return "warning";
  return "info";
}

export interface BrandReviewCredentials {
  brandKitId: string;
  aiClientId: string;
  aiClientSecret: string;
}

export async function runBrandReview(
  input: BrandReviewInput,
  credentials: BrandReviewCredentials,
): Promise<Category> {
  const { brandKitId, aiClientId, aiClientSecret } = credentials;

  const reviewInput: Record<string, string> = {};
  if (input.title) reviewInput.headline = input.title;
  if (input.metaDescription) reviewInput.metaDescription = input.metaDescription;
  if (input.metaKeywords) reviewInput.metaKeywords = input.metaKeywords;
  if (input.ogTitle) reviewInput.ogTitle = input.ogTitle;
  if (input.ogDescription) reviewInput.ogDescription = input.ogDescription;

  // Skip if there's no content to review or missing credentials
  if (Object.keys(reviewInput).length === 0 || !brandKitId || !aiClientId || !aiClientSecret) {
    return emptyBrandCategory();
  }

  try {
    const response = await fetch("/api/brand-review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandKitId,
        aiClientId,
        aiClientSecret,
        input: reviewInput,
      }),
    });

    if (!response.ok) {
      console.error("Brand review API returned:", response.status);
      return emptyBrandCategory();
    }

    const data = (await response.json()) as BrandReviewResponse;
    const reviews = data?.data?.reviews ?? [];
    return mapReviewsToCategory(reviews);
  } catch (error) {
    console.error("Brand review failed:", error);
    return emptyBrandCategory();
  }
}

function mapReviewsToCategory(reviews: SectionReview[]): Category {
  const issues: Issue[] = [];
  let issueIndex = 0;

  for (const section of reviews) {
    // Create issues from field-level reviews with score < 4
    for (const field of section.fields) {
      if (field.score >= 4) continue;

      issues.push({
        id: `brand-${issueIndex++}`,
        categoryId: "brand",
        severity: scoreToSeverity(field.score),
        title: `${formatFieldName(field.fieldId)}: Score ${field.score}/5`,
        context: field.reason,
        contextType: "text",
        suggestion: field.suggestion,
        aiSuggested: true,
        resolved: false,
      });
    }

    // If a section scored low but no individual field issues, create a section-level issue
    if (section.score <= 3 && !section.fields.some((f) => f.score < 4)) {
      issues.push({
        id: `brand-${issueIndex++}`,
        categoryId: "brand",
        severity: scoreToSeverity(section.score),
        title: `${formatSectionId(section.sectionId)}: Score ${section.score}/5`,
        context: section.reason,
        contextType: "text",
        suggestion: section.suggestion,
        aiSuggested: true,
        resolved: false,
      });
    }
  }

  return {
    id: "brand",
    label: "Brand Voice",
    icon: "palette",
    issueCount: issues.length,
    issues,
  };
}

function emptyBrandCategory(): Category {
  return {
    id: "brand",
    label: "Brand Voice",
    icon: "palette",
    issueCount: 0,
    issues: [],
  };
}

function formatFieldName(fieldId: string): string {
  return fieldId
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
}

function formatSectionId(sectionId: string): string {
  return sectionId
    .replace(/[-_]/g, " ")
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
}

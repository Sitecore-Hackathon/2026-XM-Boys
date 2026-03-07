import type { Category, Issue } from "@/types";

const NON_OPTIMIZED_FORMATS = /\.(bmp|tiff?|ico)(\?|$)/i;
const LEGACY_IMAGE_FORMATS = /\.(png|jpe?g|gif)(\?|$)/i;

interface PerformanceInput {
  ogImage?: string;
}

export function runPerformanceAnalysis(input: PerformanceInput): Category {
  const issues: Issue[] = [];
  let idx = 0;

  function addIssue(
    severity: "critical" | "warning" | "info",
    title: string,
    context: string,
    suggestion: string
  ) {
    issues.push({
      id: `performance-${idx++}`,
      categoryId: "performance",
      severity,
      title,
      context,
      contextType: "text",
      suggestion,
      aiSuggested: false,
      resolved: false,
    });
  }

  if (input.ogImage) {
    if (NON_OPTIMIZED_FORMATS.test(input.ogImage)) {
      addIssue(
        "warning",
        "OG Image Uses Non-Optimized Format",
        `OG image "${input.ogImage}" uses an unoptimized format (BMP/TIFF/ICO).`,
        "Convert the OG image to WebP, AVIF, or JPEG for better compression and faster social media loading."
      );
    } else if (LEGACY_IMAGE_FORMATS.test(input.ogImage)) {
      addIssue(
        "info",
        "OG Image Could Use Modern Format",
        `OG image uses ${input.ogImage.match(/\.\w+/)?.[0] || "legacy"} format.`,
        "Consider using WebP or AVIF format for the OG image for better compression while maintaining quality."
      );
    }
  }

  return {
    id: "performance",
    label: "Performance",
    icon: "gauge",
    issueCount: issues.length,
    issues,
  };
}

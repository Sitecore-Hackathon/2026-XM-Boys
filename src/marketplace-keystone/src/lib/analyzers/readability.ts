import type { Category, Issue } from "@/types";

interface ReadabilityInput {
  title?: string;
  metaDescription?: string;
  ogTitle?: string;
  ogDescription?: string;
}

export function runReadabilityAnalysis(input: ReadabilityInput): Category {
  const issues: Issue[] = [];
  let idx = 0;

  function addIssue(
    severity: "critical" | "warning" | "info",
    title: string,
    context: string,
    suggestion: string
  ) {
    issues.push({
      id: `readability-${idx++}`,
      categoryId: "readability",
      severity,
      title,
      context,
      contextType: "text",
      suggestion,
      aiSuggested: false,
      resolved: false,
    });
  }

  const metaText = [
    input.title,
    input.metaDescription,
    input.ogTitle,
    input.ogDescription,
  ]
    .filter(Boolean)
    .join(". ");

  if (metaText.length >= 20) {
    analyzeMetadataReadability(input, addIssue);
  }

  return {
    id: "readability",
    label: "Readability",
    icon: "book-open",
    issueCount: issues.length,
    issues,
  };
}

type AddIssueFn = (
  severity: "critical" | "warning" | "info",
  title: string,
  context: string,
  suggestion: string
) => void;

function countSyllables(word: string): number {
  word = word.toLowerCase().replace(/[^a-z]/g, "");
  if (word.length <= 3) return 1;

  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
  word = word.replace(/^y/, "");

  const matches = word.match(/[aeiouy]{1,2}/g);
  return matches ? Math.max(1, matches.length) : 1;
}

function analyzeMetadataReadability(
  input: ReadabilityInput,
  addIssue: AddIssueFn
) {
  if (input.metaDescription) {
    const words = input.metaDescription.split(/\s+/);
    const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
    const avgSyllables = syllables / words.length;

    if (avgSyllables > 2.5) {
      addIssue(
        "info",
        "Meta Description Uses Complex Words",
        `Meta description averages ${avgSyllables.toFixed(1)} syllables per word. Simpler words improve comprehension.`,
        "Replace complex words with simpler alternatives. Aim for an average of 1.5-2 syllables per word."
      );
    }
  }

  if (input.title && input.title === input.title.toUpperCase() && input.title.length > 3) {
    addIssue(
      "warning",
      "Title Uses All Caps",
      `Title "${input.title}" is written in all uppercase, which reduces readability.`,
      "Use title case or sentence case instead of all caps for better readability."
    );
  }

  if (
    input.ogDescription &&
    input.metaDescription &&
    input.ogDescription === input.metaDescription
  ) {
    addIssue(
      "info",
      "Duplicate Description Content",
      "OG description is identical to meta description. Social shares could benefit from tailored messaging.",
      "Consider customizing the OG description for social media context — make it more engaging or action-oriented."
    );
  }
}

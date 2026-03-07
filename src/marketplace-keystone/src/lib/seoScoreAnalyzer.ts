import { Field } from "@sitecore-content-sdk/core/layout";

export type MetadataFields = {
    metaTitle?: Field<string> | null;
    metaDescription?: Field<string> | null;
    metaKeywords?: Field<string> | null;
    ogTitle?: Field<string> | null;
    ogDescription?: Field<string> | null;
    ogImage?: Field<string> | null;
};

type SeoReviewItem = {
    label: string;
    passed: boolean;
    message: string;
    points: number;
};

export type SeoReview = {
    score: number;
    maxScore: number;
    status: "poor" | "fair" | "good" | "excellent";
    items: SeoReviewItem[];
    recommendations: string[];
};

const getFieldValue = (field?: Field<string> | null) =>
    typeof field?.value === "string" ? field.value.trim() : "";

const isWithinRange = (value: string, min: number, max: number) =>
    value.length >= min && value.length <= max;

const getStatus = (score: number): SeoReview["status"] => {
    if (score >= 85) {
        return "excellent";
    }

    if (score >= 70) {
        return "good";
    }

    if (score >= 50) {
        return "fair";
    }

    return "poor";
};

export const reviewSeoScore = (
    metadataFields: MetadataFields
): SeoReview => {
    const metaTitle = getFieldValue(metadataFields.metaTitle);
    const metaDescription = getFieldValue(metadataFields.metaDescription);
    const metaKeywords = getFieldValue(metadataFields.metaKeywords);
    const ogTitle = getFieldValue(metadataFields.ogTitle);
    const ogDescription = getFieldValue(metadataFields.ogDescription);
    const ogImage = getFieldValue(metadataFields.ogImage);

    const items: SeoReviewItem[] = [
        {
            label: "Meta title present",
            passed: Boolean(metaTitle),
            message: metaTitle
                ? "A meta title is available."
                : "Add a meta title for search result visibility.",
            points: 20,
        },
        {
            label: "Meta title length",
            passed: isWithinRange(metaTitle, 30, 60),
            message: isWithinRange(metaTitle, 30, 60)
                ? "Meta title length is in the recommended range."
                : "Keep the meta title between 30 and 60 characters.",
            points: 10,
        },
        {
            label: "Meta description present",
            passed: Boolean(metaDescription),
            message: metaDescription
                ? "A meta description is available."
                : "Add a meta description to improve search snippets.",
            points: 20,
        },
        {
            label: "Meta description length",
            passed: isWithinRange(metaDescription, 120, 160),
            message: isWithinRange(metaDescription, 120, 160)
                ? "Meta description length is in the recommended range."
                : "Keep the meta description between 120 and 160 characters.",
            points: 10,
        },
        {
            label: "Meta keywords present",
            passed: Boolean(metaKeywords),
            message: metaKeywords
                ? "Meta keywords are populated."
                : "Consider adding keywords for internal metadata consistency.",
            points: 5,
        },
        {
            label: "Open Graph title present",
            passed: Boolean(ogTitle),
            message: ogTitle
                ? "An Open Graph title is available."
                : "Add an Open Graph title for social sharing.",
            points: 10,
        },
        {
            label: "Open Graph description present",
            passed: Boolean(ogDescription),
            message: ogDescription
                ? "An Open Graph description is available."
                : "Add an Open Graph description for social previews.",
            points: 10,
        },
        {
            label: "Open Graph image present",
            passed: Boolean(ogImage),
            message: ogImage
                ? "An Open Graph image is available."
                : "Add an Open Graph image for richer link previews.",
            points: 10,
        },
        {
            label: "Title alignment",
            passed: Boolean(metaTitle && ogTitle && metaTitle === ogTitle),
            message:
                metaTitle && ogTitle && metaTitle === ogTitle
                    ? "Meta and Open Graph titles are aligned."
                    : "Align the meta title and Open Graph title when appropriate.",
            points: 5,
        },
    ];

    const score = items.reduce(
        (total, item) => total + (item.passed ? item.points : 0),
        0
    );

    return {
        score,
        maxScore: 100,
        status: getStatus(score),
        items,
        recommendations: items
            .filter((item) => !item.passed)
            .map((item) => item.message),
    };
};

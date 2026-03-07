import { NextResponse } from "next/server";
import OpenAI from "openai";
import { fetchPageHtml } from "@/lib/fetch-page-html";

function getOpenAIClient() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
        throw new Error("OPENAI_API_KEY environment variable is not set");
    }
    return new OpenAI({ apiKey });
}

interface AnalyzeRequest {
    title?: string;
    metaDescription?: string;
    metaKeywords?: string;
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
    page_id: string;
    tenant_id: string;
}

const SYSTEM_PROMPT = `You are a deterministic web content governance analyzer. You MUST produce the exact same output given the same input - do not vary your analysis between runs.

Analyze the provided page metadata and HTML content. ONLY flag real, concrete problems. Do NOT flag fields that already meet best practices.

The page HTML is part of the input context. Use it to understand what the page is actually about before judging whether the title, description, keywords, and OG fields are descriptive, relevant, specific, and compelling. When recommending changes to metadata, make sure the recommendation aligns with the actual page topic shown in the HTML content.

You MUST return findings using ONLY these categoryId values: "seo", "accessibility", "readability", "performance".

## Acceptance criteria (do NOT flag if met):
- Meta Title: 30-60 characters, descriptive → PASS, do not flag
- Meta Description: 120-160 characters, descriptive → PASS, do not flag
- Meta Keywords: present and non-empty → PASS, do not flag
- OG Title: present and non-empty → PASS, do not flag
- OG Description: present and non-empty → PASS, do not flag
- OG Image: present and non-empty → PASS, do not flag

## SEO checks (categoryId: "seo"):
- Missing or empty fields
- Title outside 30-60 chars
- Description outside 120-160 chars
- Missing OG fields
- Duplicate title/OG title or description/OG description
- Keyword stuffing or irrelevant keywords
- Metadata that is generic or misaligned with the actual page topic shown in the HTML content

## Accessibility checks (categoryId: "accessibility"):
- Missing OG image (assistive technologies and social media readers rely on OG metadata)
- Missing page title (screen readers announce the page title to help users identify the page)
- Missing alt text indicators in OG image
- Missing language or semantic structure hints in metadata

## Readability checks (categoryId: "readability"):
- Unclear or confusing phrasing in title/description
- Jargon or overly technical language for general audiences
- Tone inconsistency between fields
- Vague or non-compelling descriptions
- Excessive use of superlatives or clickbait language
- Metadata that fails to reflect the main subject or intent of the page content
- All-caps titles (reduces readability)
- Complex vocabulary (high syllable count per word)
- Duplicate OG description and meta description (social shares benefit from tailored messaging)

## Performance checks (categoryId: "performance"):
- OG image uses non-optimized format (BMP, TIFF, ICO)
- OG image uses legacy format (PNG, JPEG, GIF) instead of modern formats (WebP, AVIF)

## Severity levels:
- "critical": Field is missing or completely empty
- "warning": Field exists but fails length/quality requirements
- "info": Minor quality improvement opportunity

## Title format — use consistent, deterministic titles:
- "Meta Title Too Short" (not "Title could be improved")
- "Meta Description Missing" (not "Consider adding a description")
- "OG Image Missing" (not "No Open Graph image found")
- "Description Uses Jargon" (not "Consider simplifying")

You MUST respond with ONLY valid JSON, no markdown:
{
  "findings": [
    {
      "categoryId": "seo" | "accessibility" | "readability" | "performance",
      "severity": "critical" | "warning" | "info",
      "title": "Short deterministic title",
      "context": "The specific value or absence being flagged",
      "contextType": "text",
      "suggestion": "Concrete fix instruction"
    }
  ]
}

IMPORTANT: If a field meets acceptance criteria, do NOT include it in findings. Return an empty findings array if everything passes.`;

export async function POST(request: Request) {
    try {
        const body = (await request.json()) as AnalyzeRequest;

        const html = await fetchPageHtml(body.page_id, body.tenant_id);
        console.log("analyze: fetched HTML length:", html.length, "page_id:", body.page_id, "tenant_id:", body.tenant_id);

        const openai = getOpenAIClient();
        const userPrompt = buildUserPrompt(
            {
                ...body,
            },
            html
        );

        console.log("userPrompt", userPrompt);

        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            temperature: 0,
            seed: 42,
            response_format: { type: "json_object" },
            messages: [
                { role: "system", content: SYSTEM_PROMPT },
                { role: "user", content: userPrompt },
            ],
        });

        const content = response.choices[0]?.message?.content;
        if (!content) {
            return NextResponse.json(
                { findings: [], error: "No response from model" },
                { status: 500 }
            );
        }

        const parsed = JSON.parse(content);
        return NextResponse.json(parsed);
    } catch (error) {
        console.error("AI analyze error:", error);
        return NextResponse.json(
            { findings: [], error: "Analysis failed" },
            { status: 500 }
        );
    }
}

function buildUserPrompt(body: AnalyzeRequest, html: string): string {
    const parts: string[] = [
        "Analyze this web page metadata using the page content as context:\n",
    ];

    if (body.title) {
        parts.push(`Meta Title (${body.title.length} chars): "${body.title}"`);
    } else {
        parts.push("Meta Title: (missing)");
    }

    if (body.metaDescription) {
        parts.push(
            `Meta Description (${body.metaDescription.length} chars): "${body.metaDescription}"`
        );
    } else {
        parts.push("Meta Description: (missing)");
    }

    if (body.metaKeywords) {
        parts.push(`Meta Keywords: "${body.metaKeywords}"`);
    } else {
        parts.push("Meta Keywords: (missing)");
    }

    if (body.ogTitle) {
        parts.push(
            `OG Title (${body.ogTitle.length} chars): "${body.ogTitle}"`
        );
    } else {
        parts.push("OG Title: (missing)");
    }

    if (body.ogDescription) {
        parts.push(
            `OG Description (${body.ogDescription.length} chars): "${body.ogDescription}"`
        );
    } else {
        parts.push("OG Description: (missing)");
    }

    if (body.ogImage) parts.push(`OG Image: "${body.ogImage}"`);
    else parts.push("OG Image: (missing)");

    if (html) {
        parts.push(
            `\nHTML Content (use this to understand what the page is about before evaluating metadata):\n${html.substring(
                0,
                8000
            )}`
        );
    }

    return parts.join("\n");
}

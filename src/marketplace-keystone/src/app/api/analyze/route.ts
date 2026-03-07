import { NextResponse } from "next/server";
import OpenAI from "openai";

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
  html?: string;
  text?: string;
}

const SYSTEM_PROMPT = `You are a web content governance analyzer. Analyze the provided page metadata and content for issues across these categories:

- **seo**: Meta title quality (length 30-60 chars, descriptive, unique), meta description quality (length 120-160 chars, compelling), meta keywords, Open Graph fields (title, description, image), heading structure (H1 presence, hierarchy), image alt text.
- **accessibility**: Image alt text quality, link text descriptiveness, heading level hierarchy, form labels, color contrast hints.
- **readability**: Reading level, sentence complexity, passive voice, paragraph structure.
- **performance**: Image optimization (dimensions, formats), inline styles, DOM complexity, render-blocking resources.

For each issue found, return a JSON object. Severity levels:
- "critical": Must fix — blocks SEO/accessibility compliance
- "warning": Should fix — impacts quality
- "info": Nice to fix — minor improvement

contextType must be one of: "file", "code", "text"

You MUST respond with ONLY valid JSON matching this exact schema, no markdown, no explanation:
{
  "findings": [
    {
      "categoryId": "seo" | "accessibility" | "readability" | "performance",
      "severity": "critical" | "warning" | "info",
      "title": "Short issue title",
      "context": "Relevant snippet or detail",
      "contextType": "file" | "code" | "text",
      "suggestion": "How to fix it"
    }
  ]
}

If a field is empty or missing, flag it. Be thorough but practical — only report real issues.`;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AnalyzeRequest;

    const openai = getOpenAIClient();
    const userPrompt = buildUserPrompt(body);

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.2,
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

function buildUserPrompt(body: AnalyzeRequest): string {
  const parts: string[] = ["Analyze this web page content:\n"];

  if (body.title) parts.push(`Meta Title: "${body.title}"`);
  else parts.push("Meta Title: (missing)");

  if (body.metaDescription)
    parts.push(`Meta Description: "${body.metaDescription}"`);
  else parts.push("Meta Description: (missing)");

  if (body.metaKeywords) parts.push(`Meta Keywords: "${body.metaKeywords}"`);
  else parts.push("Meta Keywords: (missing)");

  if (body.ogTitle) parts.push(`OG Title: "${body.ogTitle}"`);
  else parts.push("OG Title: (missing)");

  if (body.ogDescription)
    parts.push(`OG Description: "${body.ogDescription}"`);
  else parts.push("OG Description: (missing)");

  if (body.ogImage) parts.push(`OG Image: "${body.ogImage}"`);
  else parts.push("OG Image: (missing)");

  if (body.html) parts.push(`\nHTML Content:\n${body.html.substring(0, 4000)}`);

  if (body.text) parts.push(`\nText Content:\n${body.text.substring(0, 2000)}`);

  return parts.join("\n");
}

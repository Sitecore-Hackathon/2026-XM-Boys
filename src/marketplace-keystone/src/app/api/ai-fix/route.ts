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

interface AiFixRequest {
  issueTitle: string;
  issueContext: string;
  categoryId: string;
  suggestion?: string;
  currentFieldValues?: Record<string, string>;
  page_id?: string;
  tenant_id?: string;
}

const SYSTEM_PROMPT = `You are a content optimization assistant for a CMS editor.
Your job is to generate concrete fix values for content issues.
When page content (HTML) is provided, use it to understand what the page is actually about and generate fixes that accurately reflect the page topic.
Respond with ONLY the fixed text value — no explanations, no markdown, no quotes, no labels.
The response should be ready to be inserted directly into the CMS field.`;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AiFixRequest;
    const openai = getOpenAIClient();

    let pageHtml = "";
    if (body.page_id && body.tenant_id) {
      pageHtml = await fetchPageHtml(body.page_id, body.tenant_id, 4000);
    }

    const userPrompt = buildPrompt(body, pageHtml);

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.3,
      max_tokens: 256,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) {
      return NextResponse.json(
        { fixValue: null, error: "No response from model" },
        { status: 500 }
      );
    }

    return NextResponse.json({ fixValue: content });
  } catch (error) {
    console.error("AI fix error:", error);
    return NextResponse.json(
      { fixValue: null, error: "Fix generation failed" },
      { status: 500 }
    );
  }
}

function buildPrompt(body: AiFixRequest, pageHtml: string): string {
  const fields = body.currentFieldValues || {};
  const contextParts: string[] = [];

  if (pageHtml) {
    contextParts.push(
      `Page content (use this to understand what the page is about):\n${pageHtml}\n`
    );
  }

  if (Object.keys(fields).length > 0) {
    contextParts.push("Current page metadata:");
    for (const [key, value] of Object.entries(fields)) {
      contextParts.push(`  ${key}: "${value || "(empty)"}"`);
    }
  }

  const title = body.issueTitle.toLowerCase();

  if (title.includes("meta description") || title.includes("description")) {
    return `${contextParts.join("\n")}

Write a compelling meta description for this page. Requirements:
- Between 120 and 160 characters
- Summarize the page content accurately
- Include a call to action
- Use active voice

${body.suggestion ? `Hint: ${body.suggestion}` : ""}

Meta description:`;
  }

  if (title.includes("title") && title.includes("og")) {
    return `${contextParts.join("\n")}

Write an Open Graph title optimized for social sharing. Requirements:
- Under 60 characters
- Engaging and descriptive
- Based on the existing page title if available

${body.suggestion ? `Hint: ${body.suggestion}` : ""}

OG title:`;
  }

  if (title.includes("title")) {
    return `${contextParts.join("\n")}

Write an SEO-optimized page title. Requirements:
- Between 30 and 60 characters
- Descriptive and compelling
- Include relevant keywords naturally

${body.suggestion ? `Hint: ${body.suggestion}` : ""}

Page title:`;
  }

  if (title.includes("og") && title.includes("description")) {
    return `${contextParts.join("\n")}

Write an Open Graph description for social sharing. Requirements:
- Under 160 characters
- Compelling and informative
- Optimized for social media previews

${body.suggestion ? `Hint: ${body.suggestion}` : ""}

OG description:`;
  }

  if (title.includes("keyword")) {
    return `${contextParts.join("\n")}

Generate relevant meta keywords for this page. Requirements:
- Comma-separated list
- 5-10 keywords
- Relevant to the page content

${body.suggestion ? `Hint: ${body.suggestion}` : ""}

Keywords:`;
  }

  return `${contextParts.join("\n")}

Issue: ${body.issueTitle}
Context: ${body.issueContext}
${body.suggestion ? `Hint: ${body.suggestion}` : ""}

Provide a concrete fix value:`;
}

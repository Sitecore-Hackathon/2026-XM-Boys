import { NextResponse } from "next/server";

const TOKEN_URL = "https://auth.sitecorecloud.io/oauth/token";
const BRAND_REVIEW_URL =
  "https://edge-platform.sitecorecloud.io/stream/ai-skills-api/api/skills/v1/brandreview/generate";

// Cache tokens per credential pair to avoid re-authenticating on every request
const tokenCache = new Map<string, { token: string; expiresAt: number }>();

async function getAccessToken(
  clientId: string,
  clientSecret: string
): Promise<string> {
  const cacheKey = clientId;
  const cached = tokenCache.get(cacheKey);

  // Return cached token if still valid (with 5-min buffer)
  if (cached && Date.now() < cached.expiresAt - 5 * 60 * 1000) {
    return cached.token;
  }

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
      audience: "https://api.sitecorecloud.io",
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Token request failed (${response.status}): ${text}`);
  }

  const data = await response.json();
  tokenCache.set(cacheKey, {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  });

  return data.access_token;
}

interface BrandReviewRequest {
  brandKitId: string;
  aiClientId?: string;
  aiClientSecret?: string;
  input: Record<string, string>;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as BrandReviewRequest;
    const { brandKitId, input } = body;

    if (!brandKitId || !input || Object.keys(input).length === 0) {
      return NextResponse.json({ data: { reviews: [] } }, { status: 200 });
    }

    // Resolve credentials: portal config (via request body) → env vars
    const clientId =
      body.aiClientId || process.env.SITECORE_AI_CLIENT_ID || "";
    const clientSecret =
      body.aiClientSecret || process.env.SITECORE_AI_CLIENT_SECRET || "";

    if (!clientId || !clientSecret) {
      console.warn(
        "[Brand Review] No AI credentials configured. Set aiClientId/aiClientSecret in Marketplace portal or SITECORE_AI_CLIENT_ID/SITECORE_AI_CLIENT_SECRET env vars."
      );
      return NextResponse.json({ data: { reviews: [] } }, { status: 200 });
    }

    const token = await getAccessToken(clientId, clientSecret);

    const response = await fetch(BRAND_REVIEW_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        brandkitId: brandKitId,
        input,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `Brand review API error (${response.status}):`,
        errorText
      );
      return NextResponse.json(
        { data: { reviews: [] }, error: errorText },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Brand review error:", error);
    return NextResponse.json(
      { data: { reviews: [] }, error: "Brand review failed" },
      { status: 500 }
    );
  }
}

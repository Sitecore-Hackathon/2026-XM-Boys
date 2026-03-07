import { NextResponse } from "next/server";

const SITECORE_TOKEN_URL = "https://auth.sitecorecloud.io/oauth/token";
const SITECORE_API_AUDIENCE = "https://api.sitecorecloud.io";
const SITECORE_BRAND_KITS_URL =
    "https://edge-platform.sitecorecloud.io/ai/ai-brands-api/api/brands/v1";

type BrandKitTokenPayload = {
    clientId?: string;
    clientSecret?: string;
    organizationId?: string;
};

type SitecoreTokenResponse = {
    access_token?: string;
    expires_in?: number;
    token_type?: string;
    scope?: string;
    [key: string]: unknown;
};

async function getAuthorizationToken(
    clientId: string,
    clientSecret: string
): Promise<SitecoreTokenResponse> {
    const payload = new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "client_credentials",
        audience: SITECORE_API_AUDIENCE,
    });

    const response = await fetch(SITECORE_TOKEN_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
        },
        body: payload.toString(),
        cache: "no-store",
    });

    const tokenData = (await response.json()) as SitecoreTokenResponse;

    if (!response.ok) {
        throw {
            status: response.status,
            error:
                typeof tokenData.error_description === "string"
                    ? tokenData.error_description
                    : "Failed to retrieve Sitecore authorization token",
            details: tokenData,
        };
    }

    if (!tokenData.access_token) {
        throw {
            status: 502,
            error: "Token response did not include access_token",
            details: tokenData,
        };
    }

    return tokenData;
}

function buildBrandKitQuery() {
    return new URLSearchParams({
        pageNumber: "1",
        pageSize: "50",
        referenceType: "document",
        includeDeleted: "false",
    }).toString();
}

async function parseResponseBody(response: Response) {
    const responseText = await response.text();

    if (!responseText) {
        return null;
    }

    try {
        return JSON.parse(responseText) as unknown;
    } catch {
        return responseText;
    }
}

export async function POST(request: Request) {
    try {
        const body = (await request.json()) as BrandKitTokenPayload;
        const clientId = body.clientId?.trim();
        const clientSecret = body.clientSecret?.trim();
        const organizationId = body.organizationId?.trim();

        if (!clientId || !clientSecret || !organizationId) {
            return NextResponse.json(
                {
                    error: "clientId, clientSecret and organizationId are required",
                },
                { status: 400 }
            );
        }

        const tokenData = await getAuthorizationToken(clientId, clientSecret);
        const query = buildBrandKitQuery();
        const brandKitsUrl = `${SITECORE_BRAND_KITS_URL}/organizations/${encodeURIComponent(
            organizationId
        )}/brandkits${query ? `?${query}` : ""}`;

        const response = await fetch(brandKitsUrl, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${tokenData.access_token}`,
            },
            cache: "no-store",
        });

        const brandKitsData = await parseResponseBody(response);

        if (!response.ok) {
            return NextResponse.json(
                {
                    error: "Failed to retrieve brand kits",
                    details: brandKitsData,
                },
                { status: response.status }
            );
        }

        return NextResponse.json({
            data: {
                brandKits: brandKitsData,
                token: {
                    accessToken: tokenData.access_token,
                    expiresIn: tokenData.expires_in,
                    tokenType: tokenData.token_type,
                    scope: tokenData.scope,
                },
            },
        });
    } catch (error) {
        console.error("Error retrieving Sitecore brand kits:", error);

        if (
            typeof error === "object" &&
            error !== null &&
            "status" in error &&
            "error" in error
        ) {
            return NextResponse.json(
                {
                    error:
                        typeof error.error === "string"
                            ? error.error
                            : "Failed to retrieve Sitecore authorization token",
                    details: "details" in error ? error.details : undefined,
                },
                {
                    status:
                        typeof error.status === "number" ? error.status : 500,
                }
            );
        }

        return NextResponse.json(
            { error: "Failed to retrieve Sitecore brand kits" },
            { status: 500 }
        );
    }
}

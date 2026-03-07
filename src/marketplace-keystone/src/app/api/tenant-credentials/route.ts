import { NextResponse } from "next/server";

import {
    getTenantCredentials,
    saveTenantBrandKit,
    saveTenantCredentials,
} from "@/lib/services/mongodb";

type TenantCredentialsPayload = {
    tenantId?: string;
    clientId?: string;
    clientSecret?: string;
    brandKitId?: string;
    brandKitName?: string;
};

function getValidatedTenantId(tenantId: string | null) {
    if (!tenantId) {
        return NextResponse.json(
            { error: "tenantId query parameter is required" },
            { status: 400 }
        );
    }

    return tenantId;
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const tenantId = getValidatedTenantId(searchParams.get("tenantId"));

        if (tenantId instanceof NextResponse) {
            return tenantId;
        }

        const tenantCredentials = await getTenantCredentials(tenantId);

        return NextResponse.json({ data: tenantCredentials });
    } catch (error) {
        console.error("Error loading tenant credentials:", error);

        return NextResponse.json(
            { error: "Failed to load tenant credentials" },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const body = (await request.json()) as TenantCredentialsPayload;
        const tenantId = body.tenantId?.trim();
        const clientId = body.clientId?.trim();
        const clientSecret = body.clientSecret?.trim();

        if (!tenantId || !clientId || !clientSecret) {
            return NextResponse.json(
                {
                    error: "tenantId, clientId and clientSecret are required",
                },
                { status: 400 }
            );
        }

        const tenantCredentials = await saveTenantCredentials({
            tenantId,
            clientId,
            clientSecret,
        });

        return NextResponse.json({ data: tenantCredentials });
    } catch (error) {
        console.error("Error saving tenant credentials:", error);

        return NextResponse.json(
            { error: "Failed to save tenant credentials" },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request) {
    try {
        const body = (await request.json()) as TenantCredentialsPayload;
        const tenantId = body.tenantId?.trim();
        const brandKitId = body.brandKitId?.trim();
        const brandKitName = body.brandKitName?.trim();

        if (!tenantId || !brandKitId) {
            return NextResponse.json(
                {
                    error: "tenantId and brandKitId are required",
                },
                { status: 400 }
            );
        }

        const tenantCredentials = await saveTenantBrandKit({
            tenantId,
            brandKitId,
            brandKitName,
        });

        return NextResponse.json({ data: tenantCredentials });
    } catch (error) {
        console.error("Error saving tenant brand kit:", error);

        return NextResponse.json(
            { error: "Failed to save tenant brand kit" },
            { status: 500 }
        );
    }
}

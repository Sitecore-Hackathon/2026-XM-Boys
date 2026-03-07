import { NextResponse } from "next/server";

import { getTenantCredentials } from "@/lib/services/mongodb";

function getValidatedTenantId(tenantId: string | null) {
    if (!tenantId?.trim()) {
        return NextResponse.json(
            { error: "tenantId query parameter is required" },
            { status: 400 }
        );
    }

    return tenantId.trim();
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const tenantId = getValidatedTenantId(searchParams.get("tenantId"));

        if (tenantId instanceof NextResponse) {
            return tenantId;
        }

        const tenantCredentials = await getTenantCredentials(tenantId);

        if (!tenantCredentials?.brandKitId) {
            return NextResponse.json(
                { error: "Brand kit not found for the provided tenantId" },
                { status: 404 }
            );
        }

        return NextResponse.json({
            data: {
                tenantId,
                brandKitId: tenantCredentials.brandKitId,
            },
        });
    } catch (error) {
        console.error("Error retrieving tenant brand kit:", error);

        return NextResponse.json(
            { error: "Failed to retrieve tenant brand kit" },
            { status: 500 }
        );
    }
}

"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { useSitecoreContext } from "@/context/SitecoreContext";
import { useTenantCredentials } from "@/context/TenantCredentialsContext";
import { useEffect, useState } from "react";

type BrandKitSelectorProps = {
    disabled?: boolean;
};

type BrandKit = {
    id: string;
    name: string;
};

const BrandKitSelector = ({ disabled = false }: BrandKitSelectorProps) => {
    const sitecoreContext = useSitecoreContext();
    const { tenantCredentials } = useTenantCredentials();
    const isLocked = disabled || !tenantCredentials.isConfigured;
    const [brandKits, setBrandKits] = useState<BrandKit[]>([]);
    useEffect(() => {
        if (isLocked) {
            return;
        }
        const fetchBrandKits = async () => {
            const response = await fetch("/api/brandkit", {
                method: "POST",
                body: JSON.stringify({
                    organizationId: sitecoreContext.appContext?.organizationId,
                    clientId: tenantCredentials.clientId,
                    clientSecret: tenantCredentials.clientSecret,
                }),
            });
            const data = await response.json();
            setBrandKits(data.data.brandKits);
            console.log("brand kits", data);
        };
        fetchBrandKits();
    }, [isLocked]);

    return (
        <Card style="outline" padding="lg" elevation="sm">
            <CardHeader>
                <CardTitle>Step 2. Brand Kit Selector</CardTitle>
                <CardDescription>
                    Brand kit selection is enabled only after tenant credentials
                    have been saved in step 1.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {isLocked ? (
                    <Alert variant="warning">
                        <AlertTitle>Step 2 is locked</AlertTitle>
                        <AlertDescription>
                            Complete the setup wizard first. The saved tenant
                            credentials are required before Brand Kit selection
                            can be integrated.
                        </AlertDescription>
                    </Alert>
                ) : (
                    <Alert variant="success">
                        <AlertTitle>Brand kit selection unlocked</AlertTitle>
                        <AlertDescription>
                            Credentials are configured for tenant{" "}
                            <strong>{tenantCredentials.clientId}</strong>. The
                            Brand Kit selector can now use these credentials for
                            its API integration.
                        </AlertDescription>
                    </Alert>
                )}
            </CardContent>
        </Card>
    );
};

export default BrandKitSelector;

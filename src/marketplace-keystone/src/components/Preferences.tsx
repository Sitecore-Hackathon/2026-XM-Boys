"use client";

import BrandKitSelector from "@/components/BrandKitSelector";
import SetupWizard from "@/components/SetupWizard";
import { useTenantCredentials } from "@/context/TenantCredentialsContext";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

const Preferences = () => {
    const { tenantCredentials } = useTenantCredentials();

    return (
        <div className="min-h-screen bg-body-bg px-4 py-6 text-body-text sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-3xl flex-col gap-4">
                <Card style="filled" padding="lg" elevation="none">
                    <CardHeader>
                        <CardTitle>Marketplace Setup</CardTitle>
                        <CardDescription>
                            Complete the two-step setup below. Saving tenant
                            credentials in step 1 unlocks Brand Kit selection
                            in step 2.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-subtle-text">
                            {tenantCredentials.isConfigured
                                ? "Tenant credentials are configured. Step 2 is ready."
                                : "Tenant credentials are not configured yet. Finish step 1 to continue."}
                        </p>
                    </CardContent>
                </Card>

                <SetupWizard />
                <BrandKitSelector
                    disabled={!tenantCredentials.isConfigured}
                />
            </div>
        </div>
    );
};

export default Preferences;

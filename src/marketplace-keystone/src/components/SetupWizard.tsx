"use client";

import { FormEvent, useEffect, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { useTenantCredentials } from "@/context/TenantCredentialsContext";

const inputClassName =
    "w-full rounded-md border border-border-color bg-body-bg px-3 py-2 text-sm text-body-text shadow-xs outline-none transition placeholder:text-placeholder-color focus:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20";

const SetupWizard = () => {
    const {
        tenantCredentials,
        error,
        successMessage,
        isLoading,
        isSaving,
        saveCredentials,
        clearMessages,
    } = useTenantCredentials();
    const [clientId, setClientId] = useState("");
    const [clientSecret, setClientSecret] = useState("");

    useEffect(() => {
        setClientId(tenantCredentials.clientId);
        setClientSecret(tenantCredentials.clientSecret);
    }, [tenantCredentials.clientId, tenantCredentials.clientSecret]);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        clearMessages();
        await saveCredentials({ clientId, clientSecret });
    };

    return (
        <Card style="outline" padding="lg" elevation="sm">
            <CardHeader>
                <CardTitle>Step 1. Tenant Credentials</CardTitle>
                <CardDescription>
                    Save the Marketplace client credentials for the current
                    Sitecore tenant. This step must be completed before brand
                    kit selection is available.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form className="space-y-5" onSubmit={handleSubmit}>
                    <div className="space-y-2">
                        <label
                            className="block text-sm font-medium text-body-text"
                            htmlFor="tenantId"
                        >
                            Tenant ID
                        </label>
                        <input
                            id="tenantId"
                            className={`${inputClassName} cursor-not-allowed bg-subtle-bg text-subtle-text`}
                            value={tenantCredentials.tenantId ?? ""}
                            disabled
                            readOnly
                        />
                    </div>

                    <div className="space-y-2">
                        <label
                            className="block text-sm font-medium text-body-text"
                            htmlFor="clientId"
                        >
                            Client ID
                        </label>
                        <input
                            id="clientId"
                            className={inputClassName}
                            value={clientId}
                            onChange={(event) => setClientId(event.target.value)}
                            placeholder="Enter your client id"
                            autoComplete="off"
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <label
                            className="block text-sm font-medium text-body-text"
                            htmlFor="clientSecret"
                        >
                            Client Secret
                        </label>
                        <input
                            id="clientSecret"
                            type="password"
                            className={inputClassName}
                            value={clientSecret}
                            onChange={(event) =>
                                setClientSecret(event.target.value)
                            }
                            placeholder="Enter your client secret"
                            autoComplete="off"
                            required
                        />
                    </div>

                    {error ? (
                        <Alert variant="danger">
                            <AlertTitle>Unable to save settings</AlertTitle>
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    ) : null}

                    {successMessage ? (
                        <Alert variant="success">
                            <AlertTitle>Saved</AlertTitle>
                            <AlertDescription>{successMessage}</AlertDescription>
                        </Alert>
                    ) : null}

                    <div className="flex items-center justify-between gap-3">
                        <p className="text-sm text-subtle-text">
                            {isLoading
                                ? "Loading saved credentials..."
                                : "Credentials are stored per tenant in MongoDB."}
                        </p>
                        <Button
                            type="submit"
                            disabled={
                                isLoading ||
                                isSaving ||
                                !tenantCredentials.tenantId
                            }
                        >
                            {isSaving
                                ? "Saving..."
                                : tenantCredentials.isConfigured
                                  ? "Update Credentials"
                                  : "Save and Unlock Brand Kits"}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
};

export default SetupWizard;

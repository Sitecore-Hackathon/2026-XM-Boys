"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { useSitecoreContext } from "@/context/SitecoreContext";

type TenantCredentialsResponse = {
    data: {
        tenantId: string;
        clientId: string;
        clientSecret: string;
    } | null;
    error?: string;
};

function resolveTenantId(
    appContext: ReturnType<typeof useSitecoreContext>["appContext"]
) {
    return appContext?.resourceAccess?.[0]?.tenantId ?? null;
}

const inputClassName =
    "w-full rounded-md border border-border-color bg-body-bg px-3 py-2 text-sm text-body-text shadow-xs outline-none transition placeholder:text-placeholder-color focus:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20";

const SetupWizard = () => {
    const { appContext } = useSitecoreContext();
    const tenantId = useMemo(() => resolveTenantId(appContext), [appContext]);
    const [clientId, setClientId] = useState("");
    const [clientSecret, setClientSecret] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!tenantId) {
            setIsLoading(false);
            setError("We could not determine the current Sitecore tenant.");
            return;
        }

        let isMounted = true;

        const loadTenantCredentials = async () => {
            try {
                setIsLoading(true);
                setError(null);

                const response = await fetch(
                    `/api/tenant-credentials?tenantId=${encodeURIComponent(
                        tenantId
                    )}`,
                    {
                        cache: "no-store",
                    }
                );

                const payload =
                    (await response.json()) as TenantCredentialsResponse;

                if (!response.ok) {
                    throw new Error(
                        payload.error ?? "Failed to load tenant credentials."
                    );
                }

                if (!isMounted) {
                    return;
                }

                setClientId(payload.data?.clientId ?? "");
                setClientSecret(payload.data?.clientSecret ?? "");
            } catch (error) {
                if (!isMounted) {
                    return;
                }

                setError(
                    error instanceof Error
                        ? error.message
                        : "Failed to load tenant credentials."
                );
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        void loadTenantCredentials();

        return () => {
            isMounted = false;
        };
    }, [tenantId]);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!tenantId) {
            setError("A Sitecore tenant id is required before saving.");
            return;
        }

        try {
            setIsSaving(true);
            setError(null);
            setSuccessMessage(null);

            const response = await fetch("/api/tenant-credentials", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    tenantId,
                    clientId,
                    clientSecret,
                }),
            });

            const payload =
                (await response.json()) as TenantCredentialsResponse;

            if (!response.ok) {
                throw new Error(
                    payload.error ?? "Failed to save tenant credentials."
                );
            }

            setClientId(payload.data?.clientId ?? "");
            setClientSecret(payload.data?.clientSecret ?? "");
            setSuccessMessage("Credentials saved successfully.");
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Failed to save tenant credentials."
            );
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-body-bg px-4 py-6 text-body-text sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-2xl flex-col gap-4">
                <Card style="outline" padding="lg" elevation="sm">
                    <CardHeader>
                        <CardTitle>Tenant Credentials</CardTitle>
                        <CardDescription>
                            Save the Marketplace client credentials for the
                            current Sitecore tenant.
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
                                    value={tenantId ?? ""}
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
                                    onChange={(event) =>
                                        setClientId(event.target.value)
                                    }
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
                                    <AlertTitle>
                                        Unable to save settings
                                    </AlertTitle>
                                    <AlertDescription>{error}</AlertDescription>
                                </Alert>
                            ) : null}

                            {successMessage ? (
                                <Alert variant="success">
                                    <AlertTitle>Saved</AlertTitle>
                                    <AlertDescription>
                                        {successMessage}
                                    </AlertDescription>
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
                                        isLoading || isSaving || !tenantId
                                    }
                                >
                                    {isSaving
                                        ? "Saving..."
                                        : "Save Credentials"}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default SetupWizard;

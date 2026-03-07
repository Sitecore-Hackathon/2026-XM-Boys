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
import { useTenantCredentials } from "@/context/TenantCredentialsContext";

type BrandKitSelectorProps = {
    disabled?: boolean;
};

type BrandKit = {
    id: string;
    name: string;
};

type BrandKitResponse = {
    data?: {
        brandKits?: {
            data: BrandKit[];
        };
    };
    error?: string;
};

type SaveBrandKitResponse = {
    error?: string;
};

const inputClassName =
    "w-full rounded-md border border-border-color bg-body-bg px-3 py-2 text-sm text-body-text shadow-xs outline-none transition focus:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20";

const BrandKitSelector = ({ disabled = false }: BrandKitSelectorProps) => {
    const sitecoreContext = useSitecoreContext();
    const { tenantCredentials, refresh } = useTenantCredentials();
    const isLocked = disabled || !tenantCredentials.isConfigured;
    const organizationId = sitecoreContext.appContext?.organizationId ?? "";
    const [brandKits, setBrandKits] = useState<BrandKit[]>([]);
    const [selectedBrandKitId, setSelectedBrandKitId] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [isLoadingBrandKits, setIsLoadingBrandKits] = useState(false);
    const [isSavingBrandKit, setIsSavingBrandKit] = useState(false);

    const savedBrandKitName = useMemo(() => {
        if (tenantCredentials.brandKitName) {
            return tenantCredentials.brandKitName;
        }

        return (
            brandKits.find(({ id }) => id === tenantCredentials.brandKitId)
                ?.name ?? null
        );
    }, [
        brandKits,
        tenantCredentials.brandKitId,
        tenantCredentials.brandKitName,
    ]);

    useEffect(() => {
        setSelectedBrandKitId(tenantCredentials.brandKitId ?? "");
    }, [tenantCredentials.brandKitId]);

    useEffect(() => {
        if (isLocked) {
            setBrandKits([]);
            setError(null);
            return;
        }

        if (!organizationId) {
            setError(
                "Organization id is required before loading available brand kits."
            );
            setBrandKits([]);
            return;
        }

        let isCancelled = false;

        const fetchBrandKits = async () => {
            try {
                setIsLoadingBrandKits(true);
                setError(null);

                const response = await fetch("/api/brandkit", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        organizationId,
                        clientId: tenantCredentials.clientId,
                        clientSecret: tenantCredentials.clientSecret,
                    }),
                });
                const payload = (await response.json()) as BrandKitResponse;

                if (!response.ok) {
                    throw new Error(
                        payload.error ?? "Failed to load available brand kits."
                    );
                }
                console.log("payload", payload);
                const nextBrandKits = payload.data?.brandKits?.data ?? [];

                if (isCancelled) {
                    return;
                }

                setBrandKits(nextBrandKits);

                if (nextBrandKits.length === 0) {
                    setError("No brand kits were returned for this tenant.");
                }
            } catch (loadError) {
                if (isCancelled) {
                    return;
                }

                setBrandKits([]);
                setError(
                    loadError instanceof Error
                        ? loadError.message
                        : "Failed to load available brand kits."
                );
            } finally {
                if (!isCancelled) {
                    setIsLoadingBrandKits(false);
                }
            }
        };

        void fetchBrandKits();

        return () => {
            isCancelled = true;
        };
    }, [isLocked]);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError(null);
        setSuccessMessage(null);

        if (!tenantCredentials.tenantId) {
            setError("Tenant id is required before saving a brand kit.");
            return;
        }

        const selectedBrandKit = brandKits.find(
            ({ id }) => id === selectedBrandKitId
        );

        if (!selectedBrandKit) {
            setError("Select a brand kit before saving.");
            return;
        }

        try {
            setIsSavingBrandKit(true);

            const response = await fetch("/api/tenant-credentials", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    tenantId: tenantCredentials.tenantId,
                    brandKitId: selectedBrandKit.id,
                    brandKitName: selectedBrandKit.name,
                }),
            });
            const payload = (await response.json()) as SaveBrandKitResponse;

            if (!response.ok) {
                throw new Error(payload.error ?? "Failed to save brand kit.");
            }

            await refresh();
            setSuccessMessage(
                `Brand kit "${selectedBrandKit.name}" was saved to MongoDB for this tenant.`
            );
        } catch (saveError) {
            setError(
                saveError instanceof Error
                    ? saveError.message
                    : "Failed to save brand kit."
            );
        } finally {
            setIsSavingBrandKit(false);
        }
    };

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
                    <>
                        <Alert variant="success">
                            <AlertTitle>
                                Brand kit selection unlocked
                            </AlertTitle>
                            <AlertDescription>
                                Credentials are configured for client{" "}
                                <strong>{tenantCredentials.clientId}</strong>.
                                Choose a brand kit below and save it against the
                                current tenant record.
                            </AlertDescription>
                        </Alert>

                        {error ? (
                            <Alert variant="danger">
                                <AlertTitle>Unable to load or save</AlertTitle>
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        ) : null}

                        {successMessage ? (
                            <Alert variant="success">
                                <AlertTitle>Brand kit saved</AlertTitle>
                                <AlertDescription>
                                    {successMessage}
                                </AlertDescription>
                            </Alert>
                        ) : null}

                        <form className="space-y-4" onSubmit={handleSubmit}>
                            <div className="space-y-2">
                                <label
                                    className="block text-sm font-medium text-body-text"
                                    htmlFor="brandKitId"
                                >
                                    Brand Kit
                                </label>
                                <select
                                    id="brandKitId"
                                    className={inputClassName}
                                    value={selectedBrandKitId}
                                    onChange={(event) =>
                                        setSelectedBrandKitId(
                                            event.target.value
                                        )
                                    }
                                    disabled={
                                        isLoadingBrandKits ||
                                        brandKits.length === 0
                                    }
                                >
                                    <option value="">
                                        {isLoadingBrandKits
                                            ? "Loading brand kits..."
                                            : "Select a brand kit"}
                                    </option>
                                    {brandKits.map((brandKit) => (
                                        <option
                                            key={brandKit.id}
                                            value={brandKit.id}
                                        >
                                            {brandKit.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                                <p className="text-sm text-subtle-text">
                                    {savedBrandKitName
                                        ? `Saved brand kit: ${savedBrandKitName}`
                                        : "No brand kit has been saved for this tenant yet."}
                                </p>
                                <Button
                                    type="submit"
                                    disabled={
                                        isLoadingBrandKits ||
                                        isSavingBrandKit ||
                                        !selectedBrandKitId ||
                                        selectedBrandKitId ===
                                            (tenantCredentials.brandKitId ?? "")
                                    }
                                >
                                    {isSavingBrandKit
                                        ? "Saving..."
                                        : tenantCredentials.brandKitId
                                        ? "Update Brand Kit"
                                        : "Save Brand Kit"}
                                </Button>
                            </div>
                        </form>
                    </>
                )}
            </CardContent>
        </Card>
    );
};

export default BrandKitSelector;

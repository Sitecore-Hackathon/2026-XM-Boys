"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

import { useSitecoreContext } from "@/context/SitecoreContext";

type TenantCredentials = {
    tenantId: string | null;
    clientId: string;
    clientSecret: string;
    brandKitId: string | null;
    brandKitName: string | null;
    isConfigured: boolean;
};

type TenantCredentialsResponse = {
    data: {
        tenantId: string;
        clientId: string;
        clientSecret: string;
        brandKitId?: string | null;
        brandKitName?: string | null;
    } | null;
    error?: string;
};

type SaveTenantCredentialsInput = {
    clientId: string;
    clientSecret: string;
};

type TenantCredentialsContextValue = {
    tenantCredentials: TenantCredentials;
    error: string | null;
    successMessage: string | null;
    isLoading: boolean;
    isSaving: boolean;
    refresh: () => Promise<void>;
    saveCredentials: (
        credentials: SaveTenantCredentialsInput
    ) => Promise<boolean>;
    clearMessages: () => void;
};

const TenantCredentialsContext = createContext<
    TenantCredentialsContextValue | undefined
>(undefined);

function resolveTenantId(
    appContext: ReturnType<typeof useSitecoreContext>["appContext"]
) {
    return appContext?.resourceAccess?.[0]?.tenantId ?? null;
}

export function TenantCredentialsProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const { appContext } = useSitecoreContext();
    const tenantId = useMemo(() => resolveTenantId(appContext), [appContext]);
    const [clientId, setClientId] = useState("");
    const [clientSecret, setClientSecret] = useState("");
    const [brandKitId, setBrandKitId] = useState<string | null>(null);
    const [brandKitName, setBrandKitName] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const clearMessages = useCallback(() => {
        setError(null);
        setSuccessMessage(null);
    }, []);

    const refresh = useCallback(async () => {
        if (!tenantId) {
            setClientId("");
            setClientSecret("");
            setBrandKitId(null);
            setBrandKitName(null);
            setIsLoading(false);
            setError("We could not determine the current Sitecore tenant.");
            return;
        }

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

            setClientId(payload.data?.clientId ?? "");
            setClientSecret(payload.data?.clientSecret ?? "");
            setBrandKitId(payload.data?.brandKitId ?? null);
            setBrandKitName(payload.data?.brandKitName ?? null);
        } catch (loadError) {
            setError(
                loadError instanceof Error
                    ? loadError.message
                    : "Failed to load tenant credentials."
            );
        } finally {
            setIsLoading(false);
        }
    }, [tenantId]);

    useEffect(() => {
        void refresh();
    }, [refresh]);

    const saveCredentials = useCallback(
        async ({ clientId, clientSecret }: SaveTenantCredentialsInput) => {
            if (!tenantId) {
                setError("A Sitecore tenant id is required before saving.");
                return false;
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
                setBrandKitId(payload.data?.brandKitId ?? null);
                setBrandKitName(payload.data?.brandKitName ?? null);
                setSuccessMessage(
                    "Credentials saved successfully. Brand kit selection is now unlocked."
                );

                return true;
            } catch (saveError) {
                setError(
                    saveError instanceof Error
                        ? saveError.message
                        : "Failed to save tenant credentials."
                );

                return false;
            } finally {
                setIsSaving(false);
            }
        },
        [tenantId]
    );

    const tenantCredentials = useMemo(
        () => ({
            tenantId,
            clientId,
            clientSecret,
            brandKitId,
            brandKitName,
            isConfigured: Boolean(clientId && clientSecret),
        }),
        [tenantId, clientId, clientSecret, brandKitId, brandKitName]
    );

    const value = useMemo(
        () => ({
            tenantCredentials,
            error,
            successMessage,
            isLoading,
            isSaving,
            refresh,
            saveCredentials,
            clearMessages,
        }),
        [
            tenantCredentials,
            error,
            successMessage,
            isLoading,
            isSaving,
            refresh,
            saveCredentials,
            clearMessages,
        ]
    );

    return (
        <TenantCredentialsContext.Provider value={value}>
            {children}
        </TenantCredentialsContext.Provider>
    );
}

export function useTenantCredentials() {
    const context = useContext(TenantCredentialsContext);

    if (!context) {
        throw new Error(
            "useTenantCredentials must be used within TenantCredentialsProvider"
        );
    }

    return context;
}

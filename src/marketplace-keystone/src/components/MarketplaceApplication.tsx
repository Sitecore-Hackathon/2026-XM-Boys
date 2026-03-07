"use client";

import { ExtendedUserInfo, SitecoreContext } from "@/context/SitecoreContext";
import { useMarketplaceClient } from "@/hooks/useMarketplaceClient";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import {
    ApplicationContext,
    PagesContext,
} from "@sitecore-marketplace-sdk/client";
import { useEffect, useState } from "react";

const MarketplaceApplication = ({
    children,
}: {
    children: React.ReactNode;
}) => {
    const { client, error, isInitialized } = useMarketplaceClient();
    const [appContext, setAppContext] = useState<ApplicationContext>();
    const [pagesContext, setPagesContext] = useState<PagesContext>();
    const [userInfo, setUserInfo] = useState<ExtendedUserInfo>();
    const [apiError, setApiError] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    useEffect(() => {
        if (client && !error && isInitialized) {
            // Reset error state when starting new API calls
            setApiError(false);

            Promise.all([
                client.query("application.context"),
                client.query("pages.context", {
                    subscribe: true,
                    onSuccess: (data) => {
                        setPagesContext(data);
                    },
                }),
                client.query("host.user"),
            ])
                .then(([applicationContext, pagesContext, userInfo]) => {
                    setAppContext(applicationContext.data);
                    setPagesContext(pagesContext.data);
                    setUserInfo(userInfo.data as unknown as ExtendedUserInfo);
                    setIsLoading(false);
                })
                .catch((error) => {
                    console.error("Error in application.context:", error);
                    setApiError(true);
                });
        }
        if (error) {
            setApiError(true);
        }
    }, [client, error, isInitialized]);

    // Show error message if any API call failed
    if (apiError) {
        return (
            <div className="flex flex-col items-center justify-center h-screen p-6">
                <Alert variant="danger" className="max-w-md">
                    <AlertTitle>Application Loading Error</AlertTitle>
                    <AlertDescription>
                        There was a problem loading your Application. Please try
                        refreshing the page or contact support if the issue
                        persists.
                    </AlertDescription>
                </Alert>
            </div>
        );
    }

    return (
        <SitecoreContext.Provider
            value={{ appContext, pagesContext, userInfo }}
        >
            {isLoading && (
                <div className="flex flex-col items-center justify-center h-screen gap-3">
                    <Spinner className="size-6" />
                    <p className="text-muted-foreground">
                        Please wait while we load your Application.
                    </p>
                </div>
            )}
            {!isLoading && children}
        </SitecoreContext.Provider>
    );
};

export default MarketplaceApplication;

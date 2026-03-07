"use client";

import { ExtendedUserInfo, SitecoreContext } from "@/context/SitecoreContext";
import { useMarketplaceClient } from "@/hooks/useMarketplaceClient";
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
            <div className="flex flex-col items-center justify-center h-screen">
                <div className="text-center p-6 bg-red-50 border border-red-200 rounded-lg">
                    <h2 className="text-xl font-semibold text-red-800 mb-2">
                        Application Loading Error
                    </h2>
                    <p className="text-red-600">
                        There was a problem loading your Application. Please try
                        refreshing the page or contact support if the issue
                        persists.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <SitecoreContext.Provider
            value={{ appContext, pagesContext, userInfo }}
        >
            {isLoading && (
                <div className="flex flex-col items-center justify-center h-screen">
                    <div className="text-center p-6 bg-gray-50 border border-gray-200 rounded-lg">
                        <h2 className="text-xl font-semibold text-gray-800 mb-2">
                            Loading Application...
                        </h2>
                        <p className="text-gray-600">
                            Please wait while we load your Application.
                        </p>
                    </div>
                </div>
            )}
            {!isLoading && children}
        </SitecoreContext.Provider>
    );
};

export default MarketplaceApplication;

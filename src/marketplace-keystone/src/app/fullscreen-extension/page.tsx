import MarketplaceApplication from "@/components/MarketplaceApplication";
import Preferences from "@/components/Preferences";
import { TenantCredentialsProvider } from "@/context/TenantCredentialsContext";
import { Suspense } from "react";

function Page() {
    return (
        <>
            <Suspense fallback={<div>Loading...</div>}>
                <MarketplaceApplication>
                    <TenantCredentialsProvider>
                        <Preferences />
                    </TenantCredentialsProvider>
                </MarketplaceApplication>
            </Suspense>
        </>
    );
}

export default Page;

import MarketplaceApplication from "@/components/MarketplaceApplication";
import SeoAnalyzer from "@/components/SeoAnalyzer";
import { Suspense } from "react";

function Page() {
    return (
        <>
            <Suspense fallback={<div>Loading...</div>}>
                <MarketplaceApplication>
                    <SeoAnalyzer />
                </MarketplaceApplication>
            </Suspense>
        </>
    );
}

export default Page;

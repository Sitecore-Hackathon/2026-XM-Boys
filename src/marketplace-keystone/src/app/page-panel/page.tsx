import MarketplaceApplication from "@/components/MarketplaceApplication";
import { Suspense } from "react";

function Page() {
  return (
    <>
      <Suspense fallback={<div>Loading...</div>}>
        <MarketplaceApplication>
          <div>
            <h1>Page Panel Extension</h1>
          </div>
        </MarketplaceApplication>
      </Suspense>
    </>
  );
}

export default Page;

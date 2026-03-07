import MarketplaceApplication from "@/components/MarketplaceApplication";
import SetupWizard from "@/components/SetupWizard";
import { Suspense } from "react";

function Page() {
  return (
    <>
      <Suspense fallback={<div>Loading...</div>}>
        <MarketplaceApplication>
          <SetupWizard />
        </MarketplaceApplication>
      </Suspense>
    </>
  );
}

export default Page;

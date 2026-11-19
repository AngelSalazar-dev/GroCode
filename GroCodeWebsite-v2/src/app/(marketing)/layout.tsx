import { Suspense } from "react";
import MarketingNav from "@/components/MarketingNav";
import SiteFooter from "@/components/SiteFooter";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<nav className="mkt-nav" />}>
        <MarketingNav />
      </Suspense>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}

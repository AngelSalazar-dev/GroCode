import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import SearchShortcut from "@/components/SearchShortcut";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense
        fallback={
          <header className="appnav">
            <div className="appnav-inner" />
          </header>
        }
      >
        <Navbar />
      </Suspense>
      <SearchShortcut />
      {children}
    </>
  );
}

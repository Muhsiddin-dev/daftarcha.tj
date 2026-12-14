import { Suspense } from "react";
import { MobileHeader, MobileNav } from "@/components/layout/mobile-nav";
import { Sidebar } from "@/components/layout/sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      {/* usePathname() дар роҳҳои динамикӣ бо cacheComponents Suspense мехоҳад */}
      <Suspense fallback={<aside className="hidden lg:block" />}>
        <Sidebar />
      </Suspense>
      <div className="min-w-0">
        <Suspense>
          <MobileHeader />
        </Suspense>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-24 lg:px-8 lg:py-8 lg:pb-10">
          {children}
        </main>
      </div>
      <Suspense>
        <MobileNav />
      </Suspense>
    </div>
  );
}

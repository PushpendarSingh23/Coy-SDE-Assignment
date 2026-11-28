"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Heart, Home, Lock } from "lucide-react";

interface AppShellProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  {
    href: "/home",
    label: "Home",
    icon: Home,
    match: (path: string) => path === "/home",
  },
  {
    href: "/",
    label: "Discover",
    icon: Compass,
    match: (path: string) => path === "/" || path === "/discover",
  },
  {
    href: "/matches",
    label: "Matches",
    icon: Heart,
    match: (path: string) => path === "/matches",
  },
] as const;

export function CoyWordmark() {
  return (
    <span className="inline-flex items-baseline text-[26px] font-extrabold tracking-[-0.04em] text-[#15121D] select-none">
      coy
      <span
        aria-hidden="true"
        className="ml-0.5 inline-block h-2 w-2 rounded-full bg-[#FF3D81]"
      />
    </span>
  );
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh bg-white text-[#15121D] flex flex-col md:flex-row overflow-x-hidden">
      {/* Desktop Sidebar Navigation */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:justify-between border-r-2 border-[#ECE9F2] bg-[#FFFFFF] px-5 py-6 sticky top-0 h-dvh"
      >
        <div>
          <div className="mb-8 flex items-center justify-between px-2">
            <Link href="/" className="focus:outline-none">
              <CoyWordmark />
            </Link>
            <span className="rounded-full border border-[#DDD8E8] bg-[#F6F4FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#6D6979]">
              Demo
            </span>
          </div>

          <nav className="flex flex-col gap-2">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-bold transition-all ${
                    active
                      ? "bg-[#FFE4EF] text-[#15121D] border-2 border-[#15121D] shadow-[3px_3px_0_#15121D]"
                      : "text-[#6D6979] border-2 border-transparent hover:bg-[#F6F4FA] hover:text-[#15121D]"
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${
                      active ? "text-[#FF3D81]" : "text-[#6D6979]"
                    }`}
                    strokeWidth={2.2}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="rounded-2xl border-2 border-[#ECE9F2] bg-[#F6F4FA] p-3.5 text-xs leading-relaxed text-[#6D6979]">
          <div className="mb-1 flex items-center gap-1.5 font-bold text-[#15121D]">
            <Lock className="h-3.5 w-3.5 text-[#0E8F48]" />
            <span>Double-blind privacy</span>
          </div>
          <p>
            Likes stay strictly private until both people swipe right. Passes
            never reveal incoming interest.
          </p>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#ECE9F2] bg-white/95 px-4 py-3 backdrop-blur-sm md:hidden">
        <Link href="/" className="focus:outline-none">
          <CoyWordmark />
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#15121D] bg-[#FFE45C] px-3 py-1 text-[11px] font-bold text-[#15121D] shadow-[2px_2px_0_#15121D]">
          <Lock className="h-3 w-3" />
          100% double-blind
        </span>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 flex flex-col min-w-0 pb-24 md:pb-8">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Bottom navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t-2 border-[#15121D] bg-white/95 backdrop-blur-sm md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-1 px-3 py-2">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? "bg-[#FFE4EF] text-[#15121D]"
                    : "text-[#6D6979] hover:text-[#15121D]"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${
                    active ? "text-[#FF3D81]" : "text-[#6D6979]"
                  }`}
                  strokeWidth={active ? 2.5 : 2}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/theory", label: "Theory" },
  { href: "/practice", label: "Practice" },
  { href: "/prompt-writing", label: "Part B" },
  { href: "/settings", label: "Settings" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="bg-olive-dark text-card">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-4 px-4 py-2">
        <Link href="/" className="py-2 text-lg font-bold focus-visible:outline-card">
          NSCT Prep
        </Link>
        <nav aria-label="Main">
          <ul className="flex flex-wrap sm:gap-1 max-sm:-mx-2">
            {LINKS.map(({ href, label }) => {
              const current = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-lg px-1 text-[13px] sm:px-2 sm:text-base focus-visible:outline-card ${
                      current ? "bg-card font-semibold text-olive-dark" : "hover:underline"
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}

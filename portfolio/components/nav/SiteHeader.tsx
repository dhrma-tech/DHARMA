"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive, type NavItem } from "@/lib/nav";
import ModeSwitch from "@/components/mode/ModeSwitch";
import ThemeButton from "@/components/mode/ThemeButton";
import { PaletteButton } from "@/components/palette/PaletteRoot";
import MobileMenu from "./MobileMenu";

/** One sticky header for every page; one of each control (no duplicate theme toggle). */
export default function SiteHeader({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="wordmark" aria-label="@dharma: Dharmaraj Aparadh, home">
          @dharma
        </Link>
        <nav aria-label="Primary" className="site-nav">
          <ul>
            {items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined} className="nav-link">
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="site-controls">
          <PaletteButton className="hide-sm" />
          <ModeSwitch />
          <ThemeButton />
          <MobileMenu items={items} />
        </div>
      </div>
    </header>
  );
}

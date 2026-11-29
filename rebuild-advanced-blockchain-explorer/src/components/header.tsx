"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import {
  Grid2X2,
  Bookmark,
  BookOpen,
  Sun,
  Moon,
  ArrowUpRight,
} from "lucide-react";

export function Brand({ small = false }: { small?: boolean }) {
  return (
    <span className={`brand${small ? " brand-small" : ""}`}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <path d="m2 11 16-9 16 9-16 9z" fill="#4565fa" />
        <path d="m2 17 4-2.3 12 6.8 12-6.8 4 2.3-16 9.2z" fill="#4565fa" />
        <path d="m2 23 4-2.3 12 6.8 12-6.8 4 2.3-16 9.2z" fill="#4565fa" />
      </svg>
      <span>TokenLab</span>
    </span>
  );
}
function subscribeTheme(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener("tokenlab-theme", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("tokenlab-theme", notify);
  };
}
function readTheme() {
  try {
    return localStorage.getItem("tokenlab-theme") === "dark";
  } catch {
    return document.documentElement.dataset.theme === "dark";
  }
}
export function Header() {
  const path = usePathname();
  const dark = useSyncExternalStore(subscribeTheme, readTheme, () => false);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("tokenlab-theme", next);
    } catch {
      /* Theme still works without persistence. */
    }
    window.dispatchEvent(new Event("tokenlab-theme"));
  }
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="home-link" aria-label="TokenLab home">
          <Brand />
        </Link>
        <span className="brand-divider" />
        <span className="brand-descriptor">Learning studio</span>
        <nav className="main-nav" aria-label="Main navigation">
          {[
            { href: "/", label: "Workspace", Icon: Grid2X2 },
            { href: "/library", label: "Saved experiments", Icon: Bookmark },
            { href: "/guide", label: "Field guide", Icon: BookOpen },
          ].map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className={path === href ? "nav-link active" : "nav-link"}
            >
              <Icon size={15} strokeWidth={1.7} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="header-end">
          <span className="engine-status">
            <i />
            Lab online
          </span>
          <button
            className="theme-button"
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            title={dark ? "Light theme" : "Dark theme"}
            onClick={toggle}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-left">
        <Brand small />
        <span>Explore. Adjust. Understand.</span>
      </div>
      <div>
        <span className="version">STUDIO V1.0</span>
        <Link href="/guide#methodology">
          Methodology <ArrowUpRight size={13} />
        </Link>
      </div>
    </footer>
  );
}

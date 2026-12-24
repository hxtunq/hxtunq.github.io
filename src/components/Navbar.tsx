/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React, { useState, useRef, useEffect } from "react";
import { Menu, X, Sun, Moon, Search } from "lucide-react";
import { ThemePreference, ResolvedTheme } from "../lib/theme";
import { bookItems } from "../lib/book-loader";
import { bookMetadataList } from "../data";
import { useTransitionPresence } from "../lib/useTransitionPresence";

interface NavbarProps {
  activeTab: "index" | "home" | "about" | "blog" | "notes" | "docs";
  onNavigate: (path: string) => void;
  onContactClick: () => void;
  onSearchToggle: () => void;
  themePreference?: ThemePreference;
  resolvedTheme?: ResolvedTheme;
  isDark?: boolean;
  onSetTheme?: (preference: ThemePreference) => void;
}

const hasProjects = bookItems.length > 0 || bookMetadataList.length > 0;

const navItems = [
  { key: "notes" as const, label: "News", path: "/news" },
  { key: "blog" as const, label: "Writing", path: "/writing" },
  ...(hasProjects ? [{ key: "docs" as const, label: "Documents", path: "/documents" }] : []),
  { key: "about" as const, label: "About", path: "/about" },
];

export function ThemeToggle({
  resolvedTheme,
  onSetTheme,
  className = "",
}: {
  resolvedTheme: ResolvedTheme;
  onSetTheme: (preference: ThemePreference) => void;
  className?: string;
}) {
  const dark = resolvedTheme === "dark";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button
      onClick={() => onSetTheme(dark ? "light" : "dark")}
      aria-label={label}
      title={label}
      className={`w-7 h-7 flex items-center justify-center rounded text-brand-secondary hover:text-brand-primary hover:bg-brand-surface-low transition-colors cursor-pointer outline-none ${className}`}
    >
      {dark ? <Sun className="w-[14px] h-[14px]" /> : <Moon className="w-[14px] h-[14px]" />}
    </button>
  );
}

export default function Navbar({
  activeTab,
  onNavigate,
  onSearchToggle,
  resolvedTheme = "light",
  onSetTheme,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobilePresence = useTransitionPresence(mobileMenuOpen, "--panel-close-dur");

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    mobileMenuButtonRef.current?.focus();
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMobileMenu();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 left-0 w-full z-50 bg-brand-bg/78 backdrop-blur-md border-b border-brand-surface-highest/80">
      <div className="editorial-shell h-14 flex items-center justify-between gap-4">
        <button
          onClick={() => {
            onNavigate("/");
            setMobileMenuOpen(false);
          }}
          className="shrink-0 font-serif text-[18px] sm:text-[19px] font-medium tracking-tight text-brand-primary hover:opacity-80 transition-opacity text-left outline-none cursor-pointer"
        >
          Tung <span className="italic text-brand-accent font-normal">X.</span> Hoang
        </button>

        <div className="flex items-center gap-4 md:gap-6">
          <nav aria-label="Primary" className="hidden md:flex items-center gap-1.5">
            {navItems.map(({ key, label, path }) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => onNavigate(path)}
                  aria-current={isActive ? "page" : undefined}
                  className={`font-sans text-[13.5px] px-3 py-1 rounded-full transition-colors cursor-pointer outline-none ${
                    isActive
                      ? "bg-brand-accent/10 text-brand-accent font-medium"
                      : "text-brand-secondary hover:text-brand-primary hover:bg-brand-surface-low/70"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-0.5">
            <button
              onClick={() => {
                onSearchToggle();
                if (mobileMenuOpen) closeMobileMenu();
              }}
              aria-label="Search"
              title="Search (Ctrl+K)"
              className="w-7 h-7 flex items-center justify-center rounded text-brand-secondary hover:text-brand-primary hover:bg-brand-surface-low transition-colors cursor-pointer outline-none"
            >
              <Search className="w-[14px] h-[14px]" />
            </button>

            {onSetTheme && <ThemeToggle resolvedTheme={resolvedTheme} onSetTheme={onSetTheme} />}

            <button
              ref={mobileMenuButtonRef}
              onClick={() => (mobileMenuOpen ? closeMobileMenu() : setMobileMenuOpen(true))}
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-panel"
              className="md:hidden w-8 h-8 flex items-center justify-center text-brand-primary hover:bg-brand-surface-low rounded transition-colors cursor-pointer outline-none"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobilePresence.mounted && (
        <>
          <div
            aria-hidden="true"
            inert={mobilePresence.state !== "is-open"}
            className={`md:hidden fixed inset-0 top-14 bg-black/20 z-40 transition-opacity duration-150 ${
              mobilePresence.state === "is-open" ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
            onClick={closeMobileMenu}
          />

          <div
            id="mobile-navigation-panel"
            data-open={mobilePresence.state === "is-open" ? "true" : "false"}
            aria-hidden={!mobileMenuOpen || mobilePresence.state !== "is-open"}
            inert={!mobileMenuOpen || mobilePresence.state !== "is-open"}
            style={{ "--panel-translate-y": "-8px" } as React.CSSProperties}
            className={`md:hidden absolute top-14 left-0 right-0 z-50 bg-brand-bg border-b border-brand-surface-highest shadow-md t-panel-slide ${mobilePresence.state}`}
          >
            <div className="editorial-shell py-4 flex flex-col gap-1">
              <button
                onClick={() => {
                  onNavigate("/");
                  closeMobileMenu();
                }}
                className={`text-left py-2 font-sans text-[14px] cursor-pointer ${
                  activeTab === "index" ? "text-brand-accent font-semibold" : "text-brand-on-surface-variant"
                }`}
              >
                Index
              </button>
              {navItems.map(({ key, label, path }) => {
                const active = activeTab === key;
                return (
                  <button
                    key={key}
                    onClick={() => {
                      onNavigate(path);
                      closeMobileMenu();
                    }}
                    className={`text-left py-2 font-sans text-[14px] cursor-pointer ${
                      active ? "text-brand-accent font-semibold" : "text-brand-on-surface-variant"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </header>
  );
}

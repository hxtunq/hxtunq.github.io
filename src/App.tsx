/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";

// Components Imports
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import PanspermiaBackdrop from "./components/PanspermiaBackdrop";
import IndexView from "./components/IndexView";
import HomeView from "./components/HomeView";
import BlogView from "./components/BlogView";
import BookdownView from "./components/BookdownView";
import NotesView from "./components/NotesView";
import ContactModal from "./components/ContactModal";
import SearchModal from "./components/SearchModal";

// Data & Types Imports
import { blogPosts } from "./lib/blog-loader";
import { useTheme } from "./lib/theme";

// Map retired URLs onto the current section names so old links keep working.
const normalizePath = (path: string) =>
  path
    .replace(/^\/home(?=\/|[?#]|$)/, "/about")
    .replace(/^\/(?:reading|notes)(?=\/|[?#]|$)/, "/news")
    .replace(/^\/blog(?=\/|[?#]|$)/, "/writing")
    .replace(/^\/(?:projects|docs)(?=\/|[?#]|$)/, "/documents");

const getLocationPath = () => {
  const path = window.location.pathname + window.location.search + window.location.hash;
  const target = normalizePath(path);
  if (target !== path) window.history.replaceState({}, "", target);
  return target;
};

export default function App() {
  const { preference, resolvedTheme, isDark, setPreference } = useTheme();
  const [currentPath, setCurrentPath] = useState(getLocationPath);
  const [contactOpen, setContactOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Keyboard shortcut listener (Cmd/Ctrl+K or '/' to open, Esc handled in modal)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "/" && !searchOpen) {
        const activeEl = document.activeElement;
        const isInput =
          activeEl &&
          (activeEl.tagName === "INPUT" ||
            activeEl.tagName === "TEXTAREA" ||
            (activeEl as HTMLElement).isContentEditable);
        if (!isInput) {
          e.preventDefault();
          setSearchOpen(true);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [searchOpen]);

  // Sync state with browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(getLocationPath());
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Update document title based on currentPath
  useEffect(() => {
    const cleanPath = currentPath.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
    if (cleanPath.startsWith("post/")) {
      const postId = cleanPath.substring("post/".length);
      const post = blogPosts.find((p) => p.id === postId);
      document.title = post ? `${post.title} — Xuan Tung Hoang` : "Xuan Tung Hoang";
    } else if (cleanPath === "writing" || cleanPath.startsWith("writing/")) {
      document.title = `${cleanPath === "writing/archive" ? "Writing Index" : "Writing"} — Xuan Tung Hoang`;
    } else if (cleanPath === "news" || cleanPath.startsWith("news/")) {
      document.title = "News — Xuan Tung Hoang";
    } else if (cleanPath === "documents" || cleanPath.startsWith("documents/")) {
      document.title = "Documents — Xuan Tung Hoang";
    } else if (cleanPath === "about") {
      document.title = "About — Xuan Tung Hoang";
    } else {
      document.title = "Xuan Tung Hoang — Research Repository";
    }
  }, [currentPath]);

  // Navigate helper
  const navigate = (path: string, options?: { replace?: boolean }) => {
    path = normalizePath(path);
    if (path === currentPath) return;
    const samePage = path.split(/[?#]/)[0] === currentPath.split(/[?#]/)[0];
    if (options?.replace) window.history.replaceState({}, "", path);
    else window.history.pushState({}, "", path);
    setCurrentPath(path);
    if (!samePage) window.scrollTo(0, 0);
  };

  // Toast notification trigger
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  // Derived state: Active Tab
  const activeTab = useMemo(() => {
    const cleanPath = currentPath.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
    if (cleanPath === "") return "index";
    if (cleanPath === "about") return "about";
    if (cleanPath.startsWith("post/") || cleanPath === "writing" || cleanPath.startsWith("writing/")) {
      return "blog";
    }
    if (cleanPath === "news" || cleanPath.startsWith("news/")) {
      return "notes";
    }
    if (cleanPath === "documents" || cleanPath.startsWith("documents/")) {
      return "docs";
    }
    return "index";
  }, [currentPath]);

  // Check if current route is a Quarto / Bookdown reader view
  const isBookdownReader = useMemo(() => {
    const cleanPath = currentPath.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
    const parts = cleanPath.split("/");
    return parts[0] === "documents" && parts.length >= 2;
  }, [currentPath]);

  return (
    <div className="relative min-h-screen flex flex-col justify-between text-brand-on-surface antialiased selection:bg-brand-accent selection:text-brand-accent-ink">
      {/* PANSPERMIA STAR-ATLAS BACKDROP */}
      <PanspermiaBackdrop subtle={isBookdownReader} />
      {/* TOAST SYSTEM NOTIFICATION */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-[100] bg-brand-primary text-brand-surface-lowest font-mono text-[10.5px] px-3.5 py-1.5 rounded shadow-md tracking-wider uppercase select-none pointer-events-auto"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* EDITORIAL MASTHEAD */}
      {!isBookdownReader && (
        <Navbar
          activeTab={activeTab}
          onNavigate={navigate}
          onContactClick={() => setContactOpen(true)}
          onSearchToggle={() => setSearchOpen(true)}
          themePreference={preference}
          resolvedTheme={resolvedTheme}
          isDark={isDark}
          onSetTheme={setPreference}
        />
      )}

      {/* PRIMARY VIEWER PORTAL */}
      <main className="relative z-10 flex-1">
        {activeTab === "index" && (
          <motion.div
            key="index-tab"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <IndexView navigate={navigate} />
          </motion.div>
        )}

        {activeTab === "about" && (
          <motion.div
            key="about-tab"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <HomeView onContactClick={() => setContactOpen(true)} />
          </motion.div>
        )}

        {activeTab === "blog" && (
          <motion.div
            key="blog-tab"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <BlogView
              currentPath={currentPath}
              navigate={navigate}
              onContactClick={() => setContactOpen(true)}
              onLinkHighlight={() => triggerToast("Opening external link")}
            />
          </motion.div>
        )}

        {activeTab === "docs" && (
          <motion.div
            key="docs-tab"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <BookdownView
              currentPath={currentPath}
              navigate={navigate}
              themePreference={preference}
              resolvedTheme={resolvedTheme}
              isDark={isDark}
              onSetTheme={setPreference}
            />
          </motion.div>
        )}

        {activeTab === "notes" && (
          <motion.div
            key="notes-tab"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <NotesView />
          </motion.div>
        )}
      </main>

      {/* ACADEMIC COLOPHON FOOTER */}
      {!isBookdownReader && <Footer />}

      {/* CONTACT MODAL */}
      <ContactModal isOpen={contactOpen} onClose={() => setContactOpen(false)} />

      {/* GLOBAL SEARCH MODAL */}
      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        navigate={navigate}
        triggerToast={triggerToast}
      />
    </div>
  );
}

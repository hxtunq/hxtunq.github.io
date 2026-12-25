/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React, { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  PanelLeft,
  X,
  Dna,
  TrendingUp,
  Terminal,
  LayoutGrid,
  GitBranch,
  Bug,
  Book,
} from "lucide-react";
import { bookItems } from "../lib/book-loader";
import { bookMetadataList } from "../data";
import { RenderMarkdown, parseMarkdown, slugify } from "../lib/markdown";
import { ThemePreference, ResolvedTheme } from "../lib/theme";
import type { BookChapter, BookMetadata } from "../types";
import { ThemeToggle } from "./Navbar";

function renderTOCTitle(title: string): React.JSX.Element {
  const match = title.match(/^([\d.]+)\.?\s+(.*)$/);
  if (match) {
    return (
      <>
        <span className="font-mono text-[11.5px] opacity-75 mr-1.5">{match[1]}</span>
        <span>{match[2]}</span>
      </>
    );
  }
  return <span>{title}</span>;
}

interface BookdownViewProps {
  currentPath: string;
  navigate: (path: string) => void;
  themePreference?: ThemePreference;
  resolvedTheme?: ResolvedTheme;
  isDark?: boolean;
  onSetTheme?: (preference: ThemePreference) => void;
}

export default function BookdownView({
  currentPath,
  navigate,
  onSetTheme,
  resolvedTheme = "dark",
}: BookdownViewProps) {
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const readerScrollRef = useRef<HTMLDivElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [bookSearchQuery, setBookSearchQuery] = useState("");
  const [showSidebar, setShowSidebar] = useState(
    () => (typeof window !== "undefined" ? window.innerWidth >= 768 : true)
  );
  const [activeHeadingId, setActiveHeadingId] = useState("");

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    if (themeMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [themeMenuOpen]);

  // Accepts /documents/:bookId/:chapterId (and the older /documents, /docs)
  const pathParts = useMemo(() => {
    const cleanPath = currentPath.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
    const match = cleanPath.match(/^(?:documents|projects|docs)\/(.+)$/);
    if (match) {
      const parts = match[1].split("/");
      return {
        routePrefix: "/documents",
        bookId: parts[0] || null,
        chapterId: parts[1] || null,
      };
    }
    return { routePrefix: "/documents", bookId: null, chapterId: null };
  }, [currentPath]);

  const selectedBook = useMemo(() => {
    if (!pathParts.bookId) return null;
    return bookItems.find((b) => b.id === pathParts.bookId) || null;
  }, [pathParts.bookId]);

  const activePage = useMemo(() => {
    if (!selectedBook) return null;
    if (!pathParts.chapterId) return selectedBook.chapters[0] || null;

    for (const chap of selectedBook.chapters) {
      if (chap.id === pathParts.chapterId) return chap;
      if (chap.subsections) {
        const found = chap.subsections.find((s) => s.id === pathParts.chapterId);
        if (found) return found;
      }
    }
    return selectedBook.chapters[0] || null;
  }, [selectedBook, pathParts.chapterId]);

  const flatPages = useMemo(() => {
    if (!selectedBook) return [];
    const list: BookChapter[] = [];
    selectedBook.chapters.forEach((chap) => {
      list.push(chap);
      if (chap.subsections) {
        list.push(...chap.subsections);
      }
    });
    return list;
  }, [selectedBook]);

  const activePageIndex = useMemo(() => {
    if (!activePage || flatPages.length === 0) return 0;
    return Math.max(0, flatPages.findIndex((p) => p.id === activePage.id));
  }, [activePage, flatPages]);

  // Extract Quarto right-margin "On this page" headings (H2 & H3) for current chapter
  const pageHeadings = useMemo(() => {
    if (!activePage?.contents) return [];
    const blocks = parseMarkdown(activePage.contents);
    return blocks
      .filter((b) => b.type === "heading" && (b.level === 2 || b.level === 3))
      .map((b) => ({
        id: slugify(b.text || ""),
        title: (b.text || "").replace(/\*\*|`/g, ""),
        level: b.level || 2,
      }));
  }, [activePage]);

  // Scroll reader container to top on chapter change & initialize active heading
  useEffect(() => {
    if (readerScrollRef.current) {
      readerScrollRef.current.scrollTo({ top: 0 });
    }
    setActiveHeadingId(pageHeadings[0]?.id || "");
  }, [activePage?.id, pageHeadings]);

  // Scroll-spy inside the Quarto reader pane
  useEffect(() => {
    const container = readerScrollRef.current;
    if (!container || pageHeadings.length === 0) return;

    const handleReaderScroll = () => {
      const containerTop = container.getBoundingClientRect().top;
      let current = pageHeadings[0].id;
      for (const h of pageHeadings) {
        const el = container.querySelector<HTMLElement>(`#${CSS.escape(h.id)}`);
        if (el) {
          const offset = el.getBoundingClientRect().top - containerTop;
          if (offset <= 110) {
            current = h.id;
          }
        }
      }
      setActiveHeadingId(current);
    };

    container.addEventListener("scroll", handleReaderScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleReaderScroll);
  }, [pageHeadings, activePage?.id]);

  const scrollToReaderHeading = (id: string) => {
    setActiveHeadingId(id);
    const container = readerScrollRef.current;
    if (!container) return;
    const el = container.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (el) {
      const top =
        el.getBoundingClientRect().top -
        container.getBoundingClientRect().top +
        container.scrollTop -
        28;
      container.scrollTo({ top, behavior: "smooth" });
    }
  };

  // Filter chapters list based on local book search query
  const filteredChapters = useMemo(() => {
    if (!bookSearchQuery.trim()) return selectedBook?.chapters || [];
    const q = bookSearchQuery.toLowerCase();
    const results: BookChapter[] = [];
    selectedBook?.chapters.forEach((chap) => {
      const matchRoot =
        chap.title.toLowerCase().includes(q) || chap.contents.toLowerCase().includes(q);
      const matchedSubs =
        chap.subsections?.filter(
          (sub) =>
            sub.title.toLowerCase().includes(q) || sub.contents.toLowerCase().includes(q)
        ) || [];
      if (matchRoot || matchedSubs.length > 0) {
        results.push({
          ...chap,
          subsections: matchRoot && matchedSubs.length === 0 ? chap.subsections : matchedSubs,
        });
      }
    });
    return results;
  }, [selectedBook, bookSearchQuery]);

  const filteredPublishedBooks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return bookItems;
    return bookItems.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        (b.tags || []).some((t) => t.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const filteredDraftBooks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return bookMetadataList.filter(
      (b) =>
        b.published === false &&
        (!q ||
          b.title.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          (b.tags || []).some((t) => t.toLowerCase().includes(q)))
    );
  }, [searchQuery]);

  const compendiaPublished = useMemo(
    () => filteredPublishedBooks.filter((b) => b.category === "resources"),
    [filteredPublishedBooks]
  );
  const projectsPublished = useMemo(
    () => filteredPublishedBooks.filter((b) => b.category !== "resources"),
    [filteredPublishedBooks]
  );

  const compendiaDrafts = useMemo(
    () => filteredDraftBooks.filter((b) => b.category === "resources"),
    [filteredDraftBooks]
  );
  const projectsDrafts = useMemo(
    () => filteredDraftBooks.filter((b) => b.category !== "resources"),
    [filteredDraftBooks]
  );

  const goToChapter = (chapterId: string) => {
    if (selectedBook) {
      navigate(`/documents/${selectedBook.id}/${chapterId}`);
    }
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setShowSidebar(false);
    }
  };

  const bookIcon = (iconName: string) => {
    const cls = "w-[18px] h-[18px]";
    switch (iconName) {
      case "biotech":
        return <Dna className={cls} />;
      case "insights":
        return <TrendingUp className={cls} />;
      case "terminal":
        return <Terminal className={cls} />;
      case "scatter_plot":
        return <LayoutGrid className={cls} />;
      case "account_tree":
        return <GitBranch className={cls} />;
      case "bug_report":
        return <Bug className={cls} />;
      default:
        return <Book className={cls} />;
    }
  };

  const bookIconColor = (iconName: string) => {
    switch (iconName) {
      case "biotech":
        return "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300";
      case "insights":
        return "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300";
      case "terminal":
        return "bg-teal-50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800/60 text-teal-700 dark:text-teal-300";
      case "scatter_plot":
        return "bg-pink-50 dark:bg-pink-950/40 border-pink-200 dark:border-pink-800/60 text-pink-700 dark:text-pink-300";
      case "account_tree":
        return "bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800/60 text-purple-700 dark:text-purple-300";
      case "bug_report":
        return "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-300";
      default:
        return "bg-brand-accent/10 border-brand-accent/25 text-brand-accent";
    }
  };

  // Rounded card for a volume; drafts are shown dimmed and are not clickable
  const renderCard = (book: BookMetadata, published: boolean) => {
    const item = published ? bookItems.find((b) => b.id === book.id) : undefined;
    const firstChapter = item?.chapters[0];
    const target = `/documents/${book.id}${firstChapter ? `/${firstChapter.id}` : ""}`;
    const open = () => published && navigate(target);
    return (
      <article
        key={book.id}
        role={published ? "link" : undefined}
        tabIndex={published ? 0 : undefined}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === "Enter") open();
        }}
        className={`group flex flex-col gap-4 p-5 rounded-2xl border border-brand-surface-highest bg-brand-surface-lowest/75 backdrop-blur-[2px] transition-colors outline-none focus-visible:border-brand-accent ${
          published ? "cursor-pointer hover:border-brand-accent/55 hover:bg-brand-surface-lowest" : "opacity-65"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${bookIconColor(book.iconName)}`}>
            {bookIcon(book.iconName)}
          </div>
          {book.language && <span className="font-mono text-[11px] text-brand-secondary">{book.language}</span>}
        </div>
        <div className="space-y-2">
          <h3 className="font-serif text-[19px] font-medium leading-snug text-brand-primary group-hover:text-brand-accent transition-colors">
            {book.title}
          </h3>
          {book.description && (
            <p className="font-sans text-[13.5px] leading-relaxed text-brand-on-surface-variant">{book.description}</p>
          )}
        </div>
        <div className="mt-auto pt-1 flex items-center justify-between gap-3">
          <div className="flex flex-wrap gap-x-2 gap-y-1">
            {book.tags?.slice(0, 3).map((t) => (
              <span key={t} className="font-mono text-[10.5px] text-brand-accent/80">
                #{t}
              </span>
            ))}
          </div>
          {published ? (
            <ArrowRight className="w-4 h-4 shrink-0 text-brand-accent/70 group-hover:text-brand-accent group-hover:translate-x-0.5 transition-all" />
          ) : (
            <span className="font-mono text-[10.5px] text-brand-secondary shrink-0">Coming soon</span>
          )}
        </div>
      </article>
    );
  };

  const renderChapterTree = () => (
    <nav aria-label="Book chapters" className="space-y-0.5">
      {filteredChapters.map((chap, idx) => {
        const isRootActive = activePage?.id === chap.id;
        const prevChap = idx > 0 ? filteredChapters[idx - 1] : null;
        const showSectionHeader =
          chap.section && (!prevChap || prevChap.section !== chap.section);

        return (
          <div key={chap.id} className="space-y-0.5">
            {showSectionHeader && (
              <div
                className={`font-mono text-[10px] font-semibold text-brand-secondary tracking-[0.1em] uppercase px-2.5 select-none ${
                  idx === 0 ? "pt-1 pb-1" : "pt-4 pb-1"
                }`}
              >
                {chap.section}
              </div>
            )}
            <button
              onClick={() => goToChapter(chap.id)}
              className={`w-full text-left font-sans text-[13px] leading-snug px-2.5 py-1.5 rounded-xs transition-colors block cursor-pointer border-l-2 ${
                isRootActive
                  ? "border-brand-accent bg-brand-accent/8 text-brand-accent font-medium"
                  : "border-transparent text-brand-on-surface-variant hover:text-brand-primary hover:bg-brand-surface-high/40"
              }`}
            >
              {renderTOCTitle(chap.title)}
            </button>

            {chap.subsections && chap.subsections.length > 0 && (
              <div className="space-y-0.5">
                {chap.subsections.map((sub) => {
                  const isSubActive = activePage?.id === sub.id;
                  return (
                    <button
                      key={sub.id}
                      onClick={() => goToChapter(sub.id)}
                      className={`w-full text-left font-sans text-[12.5px] leading-snug pl-6 pr-2.5 py-1 rounded-xs transition-colors block cursor-pointer border-l-2 ${
                        isSubActive
                          ? "border-brand-accent bg-brand-accent/8 text-brand-accent font-medium"
                          : "border-transparent text-brand-secondary hover:text-brand-primary hover:bg-brand-surface-high/40"
                      }`}
                    >
                      {renderTOCTitle(sub.title)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );

  const prevChapter = activePageIndex > 0 ? flatPages[activePageIndex - 1] : null;
  const nextChapter =
    activePageIndex < flatPages.length - 1 ? flatPages[activePageIndex + 1] : null;

  return (
    <div className="w-full">
      <AnimatePresence mode="wait">
        {!selectedBook ? (
          /* =========================================================
             OUTSIDE MODE: NORMAL EDITORIAL CATALOG PAGE
             ========================================================= */
          <motion.div
            key="projects-catalog"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="editorial-shell pt-10 md:pt-14 pb-12"
          >
            {/* Masthead */}
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-brand-surface-highest">
              <div className="max-w-[620px]">
                <h1 className="font-serif text-[28px] sm:text-[34px] font-normal text-brand-primary tracking-tight">
                  Documents
                </h1>
              </div>

              <div className="relative w-full md:w-[270px] shrink-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-secondary w-3.5 h-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter volumes…"
                  className="w-full bg-brand-surface-low border border-brand-surface-highest focus:border-brand-primary outline-none py-2 pl-8.5 pr-7 text-[13px] font-sans text-brand-on-surface rounded-xs placeholder:text-brand-secondary/60"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear filter"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-secondary hover:text-brand-primary cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </header>

            {/* § 01 — Resources */}
            <section className="pt-9 md:pt-11">
              <div className="flex items-baseline gap-3 mb-5">
                <span className="font-serif text-[24px] leading-none text-brand-accent tabular-nums">01</span>
                <h2 className="font-serif text-[20px] font-medium text-brand-primary">Resources</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                {compendiaPublished.map((book) => renderCard(book, true))}
                {compendiaDrafts.map((book) => renderCard(book, false))}
              </div>
              {compendiaPublished.length === 0 && compendiaDrafts.length === 0 && (
                <p className="font-sans text-sm text-brand-secondary">No matching resources.</p>
              )}
            </section>

            {/* § 02 — Projects */}
            <section className="pt-10 md:pt-12">
              <div className="flex items-baseline gap-3 mb-5">
                <span className="font-serif text-[24px] leading-none text-brand-accent tabular-nums">02</span>
                <h2 className="font-serif text-[20px] font-medium text-brand-primary">Projects</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                {projectsPublished.map((book) => renderCard(book, true))}
                {projectsDrafts.map((book) => renderCard(book, false))}
              </div>
              {projectsPublished.length === 0 && projectsDrafts.length === 0 && (
                <p className="font-sans text-sm text-brand-secondary">No matching projects.</p>
              )}
            </section>
          </motion.div>
        ) : (
          /* =========================================================
             INSIDE MODE: AUTHENTIC 3-COLUMN QUARTO BOOK READER
             ========================================================= */
          <motion.div
            key="quarto-reader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 bg-brand-bg/86 backdrop-blur-[3px] flex flex-col h-[100dvh] w-full overflow-hidden"
          >
            {/* Quarto Top Header Bar */}
            <header className="h-12 border-b border-brand-surface-highest/85 flex items-center justify-between px-3 sm:px-5 bg-brand-bg/85 backdrop-blur-md shrink-0 z-20">
              <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                <button
                  onClick={() => setShowSidebar(!showSidebar)}
                  title="Toggle chapter sidebar"
                  aria-label="Toggle chapter sidebar"
                  className="p-1.5 rounded text-brand-secondary hover:text-brand-primary hover:bg-brand-surface-low transition-colors cursor-pointer"
                >
                  <PanelLeft className="w-4 h-4" />
                </button>

                <button
                  onClick={() => navigate("/documents")}
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-brand-secondary hover:text-brand-primary transition-colors cursor-pointer shrink-0"
                  title="Return to Documents"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Documents</span>
                </button>

                <span className="text-brand-surface-highest select-none">/</span>

                <button
                  onClick={() =>
                    navigate(`/documents/${selectedBook.id}/${selectedBook.chapters[0]?.id}`)
                  }
                  className="font-serif text-[15.5px] sm:text-[16.5px] font-medium text-brand-primary truncate hover:text-brand-accent transition-colors cursor-pointer text-left"
                >
                  {selectedBook.title}
                </button>
              </div>

              {/* Right Utilities: Book Filter & Theme */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="relative hidden sm:block">
                  <Search className="w-3.5 h-3.5 text-brand-secondary absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bookSearchQuery}
                    onChange={(e) => setBookSearchQuery(e.target.value)}
                    placeholder="Filter chapters…"
                    className="bg-brand-surface-low border border-brand-surface-highest focus:border-brand-primary outline-none text-[12px] pl-8 pr-6 py-1 rounded-xs w-[170px] md:w-[200px] text-brand-on-surface placeholder:text-brand-secondary/60 font-sans"
                  />
                  {bookSearchQuery && (
                    <button
                      onClick={() => setBookSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-brand-secondary hover:text-brand-primary cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {onSetTheme && <ThemeToggle resolvedTheme={resolvedTheme} onSetTheme={onSetTheme} />}
              </div>
            </header>

            {/* Mobile Chapter Drawer */}
            <AnimatePresence>
              {showSidebar && (
                <div className="md:hidden fixed inset-0 top-12 z-40 flex">
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    onClick={() => setShowSidebar(false)}
                    className="fixed inset-0 top-12 bg-black/30"
                  />
                  <motion.aside
                    initial={{ x: "-100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "-100%" }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="relative w-[84%] max-w-[300px] h-full bg-brand-bg border-r border-brand-surface-highest flex flex-col shadow-xl z-10"
                  >
                    <div className="p-3 border-b border-brand-surface-highest">
                      <input
                        type="text"
                        value={bookSearchQuery}
                        onChange={(e) => setBookSearchQuery(e.target.value)}
                        placeholder="Filter chapters…"
                        className="w-full bg-brand-surface-low border border-brand-surface-highest outline-none text-xs px-2.5 py-1.5 rounded-xs text-brand-on-surface font-sans"
                      />
                    </div>
                    <div className="flex-1 px-3 py-4 overflow-y-auto scrollbar-subtle">
                      {renderChapterTree()}
                    </div>
                  </motion.aside>
                </div>
              )}
            </AnimatePresence>

            {/* Quarto 3-Column Body: Left Chapters · Center Manuscript · Right "On this page" */}
            <div className="flex flex-1 min-h-0 overflow-hidden">
              {/* Column 1: Left Chapter Tree (Desktop) */}
              {showSidebar && (
                <aside className="hidden md:flex w-[276px] shrink-0 bg-brand-surface-low/45 border-r border-brand-surface-highest flex-col h-full overflow-hidden">
                  <div className="flex-1 px-3.5 py-5 overflow-y-auto scrollbar-subtle">
                    {renderChapterTree()}
                  </div>
                  <div className="px-4 py-2.5 border-t border-brand-surface-highest flex items-center justify-between font-mono text-[10.5px] text-brand-secondary">
                    <span>Quarto Volume</span>
                    <span>
                      {activePageIndex + 1} / {flatPages.length}
                    </span>
                  </div>
                </aside>
              )}

              {/* Column 2 & 3 Wrapper (Scrolling Reader Container) */}
              <div
                ref={readerScrollRef}
                className="flex-1 h-full overflow-y-auto"
              >
                <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-12 py-8 md:py-11 flex items-start justify-between gap-10">
                  {/* Column 2: Center Manuscript Prose */}
                  <main className="flex-1 max-w-[720px] min-w-0 mx-auto xl:mx-0">
                    {activePage ? (
                      <article>
                        <header className="pb-6 mb-7 border-b border-brand-surface-highest">
                          {activePage.section && (
                            <div className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-brand-secondary mb-2">
                              {activePage.section}
                            </div>
                          )}
                          <h1 className="font-serif text-[26px] sm:text-[32px] leading-[1.22] font-normal text-brand-primary tracking-tight">
                            {activePage.title}
                          </h1>
                        </header>

                        <div className="prose prose-slate max-w-none text-[14.5px] leading-[1.75] text-brand-on-surface font-sans">
                          <RenderMarkdown markdown={activePage.contents} />
                        </div>

                        {/* Quarto-style Bottom Previous / Next Chapter Pagination */}
                        <nav
                          aria-label="Chapter pagination"
                          className="mt-14 pt-6 border-t border-brand-surface-highest grid grid-cols-1 sm:grid-cols-2 gap-4"
                        >
                          {prevChapter ? (
                            <button
                              onClick={() => goToChapter(prevChapter.id)}
                              className="group text-left p-3.5 rounded border border-brand-surface-highest hover:border-brand-primary transition-colors cursor-pointer"
                            >
                              <div className="font-mono text-[10px] uppercase tracking-wider text-brand-secondary mb-1">
                                ← Previous
                              </div>
                              <div className="font-serif text-[15.5px] text-brand-primary group-hover:text-brand-accent transition-colors line-clamp-1">
                                {prevChapter.title}
                              </div>
                            </button>
                          ) : (
                            <div className="hidden sm:block" />
                          )}

                          {nextChapter && (
                            <button
                              onClick={() => goToChapter(nextChapter.id)}
                              className="group text-left sm:text-right p-3.5 rounded border border-brand-surface-highest hover:border-brand-primary transition-colors cursor-pointer"
                            >
                              <div className="font-mono text-[10px] uppercase tracking-wider text-brand-secondary mb-1">
                                Next →
                              </div>
                              <div className="font-serif text-[15.5px] text-brand-primary group-hover:text-brand-accent transition-colors line-clamp-1">
                                {nextChapter.title}
                              </div>
                            </button>
                          )}
                        </nav>
                      </article>
                    ) : (
                      <div className="text-center py-20 text-brand-secondary">
                        <BookOpenText className="w-7 h-7 mx-auto opacity-35 mb-2" />
                        <span className="font-sans text-sm">Chapter not found.</span>
                      </div>
                    )}
                  </main>

                  {/* Column 3: Quarto Right Margin Outline ("On this page") */}
                  {pageHeadings.length > 0 && (
                    <aside className="hidden xl:block w-[216px] shrink-0 sticky top-8">
                      <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-brand-secondary mb-2.5">
                        On this page
                      </div>
                      <nav
                        aria-label="On this page"
                        className="border-l border-brand-surface-highest flex flex-col"
                      >
                        {pageHeadings.map((h) => {
                          const isActive = activeHeadingId === h.id;
                          return (
                            <button
                              key={h.id}
                              onClick={() => scrollToReaderHeading(h.id)}
                              className={`text-left py-1.5 pr-2 text-[12px] font-sans leading-snug transition-colors cursor-pointer -ml-px border-l-2 ${
                                h.level === 3 ? "pl-5" : "pl-3"
                              } ${
                                isActive
                                  ? "border-brand-accent text-brand-accent font-medium"
                                  : "border-transparent text-brand-secondary hover:text-brand-primary"
                              }`}
                            >
                              {h.title}
                            </button>
                          );
                        })}
                      </nav>
                    </aside>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

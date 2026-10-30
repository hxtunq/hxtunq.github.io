/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, X, List } from "lucide-react";
import BlogDirectory, { BlogSectionNav } from "./BlogDirectory";
import { blogPosts } from "../lib/blog-loader";
import { slugify, parseMarkdown, RenderMarkdown } from "../lib/markdown";
import CommentSection from "./CommentSection";

interface BlogViewProps {
  currentPath: string;
  navigate: (path: string, options?: { replace?: boolean }) => void;
  onContactClick: () => void;
  onLinkHighlight?: () => void;
}

export default function BlogView({
  currentPath,
  navigate,
  onContactClick,
  onLinkHighlight
}: BlogViewProps) {
  // State managers
  const selectedPost = useMemo(() => {
    const cleanPath = currentPath.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
    if (cleanPath.startsWith("post/")) {
      const postId = cleanPath.substring("post/".length);
      return blogPosts.find((p) => p.id === postId) || null;
    }
    return null;
  }, [currentPath]);
  const [showTOC, setShowTOC] = useState(false);

  // Dynamic TOC items based on Markdown content headings (H2 & H3)
  // Can be enabled/disabled per post via frontmatter `toc: true` / `toc: false`
  const tocItems = useMemo(() => {
    if (!selectedPost || !selectedPost.contentMarkdown) return [];
    if (selectedPost.toc === false) return [];
    const blocks = parseMarkdown(selectedPost.contentMarkdown);
    return blocks
      .filter((b) => b.type === "heading" && (b.level === 2 || b.level === 3))
      .map((b) => ({
        id: slugify(b.text || ""),
        title: b.text || "",
        level: b.level || 2,
      }));
  }, [selectedPost]);

  const [activeTOCSection, setActiveTOCSection] = useState("");

  // Smooth scroll to a specific heading section
  const scrollToSection = (id: string) => {
    setActiveTOCSection(id);
    const element = document.getElementById(id);
    if (element) {
      const yOffset = -90; // offset for fixed header
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  // Auto-scroll to top and auto open/hide TOC when active post shifts
  useEffect(() => {
    if (selectedPost && !window.location.hash) window.scrollTo({ top: 0, behavior: "smooth" });
    // If post explicitly specifies `toc: true`, auto open TOC sidebar; otherwise keep closed
    if (selectedPost?.toc === true && tocItems.length > 0) {
      setShowTOC(true);
    } else {
      setShowTOC(false);
    }
    if (tocItems.length > 0) {
      setActiveTOCSection(tocItems[0].id);
    }
  }, [selectedPost, tocItems]);

  useEffect(() => {
    if (!selectedPost || !window.location.hash) return;
    const frame = requestAnimationFrame(() => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedPost, currentPath]);

  // Handle active heading detection based on scroll position in detail view
  useEffect(() => {
    if (!selectedPost || tocItems.length === 0) return;

    const handleScroll = () => {
      const headerThreshold = 140; // pixel offset from viewport top
      let currentSection = tocItems[0].id;

      for (const item of tocItems) {
        const el = document.getElementById(item.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= headerThreshold) {
            currentSection = item.id;
          }
        }
      }
      setActiveTOCSection(currentSection);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    const timer = setTimeout(handleScroll, 60);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      clearTimeout(timer);
    };
  }, [selectedPost, tocItems]);

  return (
    <div className="w-full">
      {!selectedPost && <div className="blog-scaffold blog-nav-wrap"><BlogSectionNav currentPath={currentPath} navigate={navigate} /></div>}
      <AnimatePresence mode="wait">
        {!selectedPost ? (
          <BlogDirectory currentPath={currentPath} navigate={navigate} />
        ) : (
          /* ==============================================================
             DETAILED SCIENTIFIC POST VIEW - BOOKDOWN THEME (Image 1 Layout)
             ============================================================== */
          <motion.div
            key="detail-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="max-w-container-max mx-auto px-4 md:px-6 pt-12 md:pt-14 pb-16 relative"
          >
            {/* Desktop TOC Toggle Button: Shown when TOC is closed, placed at far-left aligned with metadata row */}
            {tocItems.length > 0 && !showTOC && (
              <div className="hidden md:block absolute left-4 md:left-6 top-12 md:top-14 pt-0.5 z-20">
                <button
                  onClick={() => setShowTOC(true)}
                  className="inline-flex items-center justify-center p-2 rounded-[0.25rem] text-xs font-sans font-medium transition-all border border-brand-surface-highest bg-brand-surface-low/80 hover:bg-brand-surface-lowest text-brand-on-surface hover:text-brand-primary shadow-xs cursor-pointer"
                  title="Table of Contents"
                  aria-label="Table of Contents"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className={`flex flex-col md:flex-row gap-8 lg:gap-12 relative ${!showTOC ? "justify-center" : ""}`}>
              {/* Desktop TOC Sidebar Panel: When open, sits in flow (280px) and pushes the article to the right */}
              <AnimatePresence>
                {showTOC && tocItems.length > 0 && (
                  <motion.aside
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="hidden md:flex flex-col bg-brand-surface-low/40 border border-brand-surface-highest w-full md:w-[280px] shrink-0 p-6 md:sticky md:top-24 h-fit max-h-[70vh] rounded-[0.25rem] gap-6 overflow-y-auto scrollbar-subtle"
                  >
                    <div className="space-y-6">
                      {/* Table of Contents Header with Hide button */}
                      <div className="flex items-center justify-between border-b border-brand-surface-highest pb-2">
                        <div className="flex items-center gap-2">
                          <List className="w-3.5 h-3.5 text-brand-primary" />
                          <h2 className="font-sans text-[11px] font-bold text-brand-secondary tracking-widest uppercase">
                            Table of Contents
                          </h2>
                        </div>
                        <button
                          onClick={() => setShowTOC(false)}
                          title="Hide Table of Contents"
                          className="p-1 text-brand-on-surface-variant hover:text-brand-primary transition-colors rounded hover:bg-brand-surface-lowest cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Interactive Table of Contents */}
                      <nav aria-label="Table of contents" className="flex flex-col gap-1 w-full">
                        {tocItems.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => scrollToSection(item.id)}
                            className={`flex items-center gap-3 text-left w-full px-2.5 py-1.5 text-xs font-sans font-medium transition-all cursor-pointer rounded-[0.2rem] ${
                              activeTOCSection === item.id
                                ? "bg-brand-surface-lowest text-brand-primary font-bold border-l-2 border-brand-primary"
                                : "text-brand-on-surface-variant hover:bg-brand-surface-lowest/50"
                            }`}
                          >
                            <span>{item.title}</span>
                          </button>
                        ))}
                      </nav>
                    </div>

                    {/* Sidebar bottom action */}
                    <div className="pt-6 border-t border-brand-surface-highest">
                      <button
                        onClick={() => navigate("/blog")}
                        className="w-full font-sans text-[10px] text-brand-on-surface-variant hover:text-brand-primary flex items-center justify-center gap-1.5 transition-colors py-1 cursor-pointer"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        <span>Back to Blog Directory</span>
                      </button>
                    </div>
                  </motion.aside>
                )}
              </AnimatePresence>

              {/* MAIN ARTICLE READING CANVAS */}
              <div className={`flex-1 max-w-reading-width min-w-0 ${!showTOC ? "mx-auto" : ""}`}>
                <article className="w-full">
                  {/* Mobile toggle button (when on phone screens) */}
                  {tocItems.length > 0 && (
                    <div className="md:hidden mb-4 flex items-center justify-between">
                      <button
                        onClick={() => setShowTOC((prev) => !prev)}
                        className={`inline-flex items-center justify-center p-2 rounded-[0.25rem] text-xs font-sans font-medium transition-all border cursor-pointer ${
                          showTOC
                            ? "border-brand-primary bg-brand-primary text-brand-surface-lowest shadow-xs"
                            : "border-brand-surface-highest bg-brand-surface-low/80 hover:bg-brand-surface-lowest text-brand-on-surface hover:text-brand-primary shadow-xs"
                        }`}
                        title={showTOC ? "Hide Table of Contents" : "Show Table of Contents"}
                        aria-label="Table of Contents"
                      >
                        <List className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Mobile Collapsible TOC Drawer */}
                  <AnimatePresence>
                    {showTOC && tocItems.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="md:hidden mb-6 p-4 bg-brand-surface-low/60 border border-brand-surface-highest rounded-[0.25rem] overflow-hidden"
                      >
                        <div className="flex items-center justify-between mb-3 border-b border-brand-surface-highest pb-2">
                          <div className="flex items-center gap-2">
                            <List className="w-3.5 h-3.5 text-brand-primary" />
                            <span className="font-sans text-[11px] font-bold text-brand-secondary tracking-widest uppercase">
                              Table of Contents
                            </span>
                          </div>
                          <button
                            onClick={() => setShowTOC(false)}
                            className="p-1 text-brand-on-surface-variant hover:text-brand-primary cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <nav className="flex flex-col gap-1">
                          {tocItems.map((item) => (
                            <button
                              key={item.id}
                              onClick={() => {
                                scrollToSection(item.id);
                                setShowTOC(false);
                              }}
                              className={`flex items-center gap-2 text-left w-full px-2.5 py-1.5 text-xs font-sans transition-all rounded-[0.2rem] ${
                                activeTOCSection === item.id
                                  ? "bg-brand-surface-lowest text-brand-primary font-bold border-l-2 border-brand-primary"
                                  : "text-brand-on-surface-variant hover:bg-brand-surface-lowest/50"
                              }`}
                            >
                              <span>{item.title}</span>
                            </button>
                          ))}
                        </nav>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* ARTICLE HEADER CONTAINER */}
                  <header className="mb-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-brand-on-surface-variant/70 mb-6 tracking-wider">
                      {/* Left: Category • Date */}
                      <div className="flex items-center gap-2">
                        <span className="font-sans font-bold text-brand-secondary uppercase">{selectedPost.category}</span>
                        <span>•</span>
                        <span>{selectedPost.date}</span>
                      </div>

                      {/* Right: Tags */}
                      {selectedPost.tags && selectedPost.tags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          {selectedPost.tags.map((tag) => (
                            <span
                              key={tag}
                              className="font-mono text-[10.5px] sm:text-[11px] text-brand-secondary/80"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <h1 className="font-sans text-xl sm:text-2xl leading-snug text-brand-primary font-bold tracking-tight mb-3.5">
                      {selectedPost.title}
                    </h1>
                    <p hidden className="font-sans text-brand-on-surface-variant text-sm leading-relaxed text-justify font-light">
                      {selectedPost.abstract}
                    </p>
                  </header>

                  {/* FEATURED DIAGRAM CONTAINER (Active if featured, fallback styling otherwise) */}
                  {selectedPost.id === "featured-ai" ? (
                    <figure className="mb-6">
                      <div className="w-full aspect-[16/10] sm:h-[400px] bg-[#0c182a] rounded-lg overflow-hidden relative border border-brand-surface-highest">
                        {/* Generates depth overlays */}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/20 to-transparent z-10 pointer-events-none"></div>
                        <img
                          alt="Conceptual visualization of neural network pathways in academic datasets"
                          className="w-full h-full object-cover mix-blend-luminosity opacity-85 hover:scale-101 transition-transform duration-300"
                          src={selectedPost.imageUrl}
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <figcaption className="mt-3 font-mono text-[10px] text-brand-on-surface-variant tracking-wider uppercase text-center">
                        {selectedPost.caption}
                      </figcaption>
                    </figure>
                  ) : (
                    <div className="h-[1.5px] bg-brand-surface-highest mb-6"></div>
                  )}

                  {/* DETAILED CONTENT SECTIONS */}
                  {selectedPost.contentMarkdown ? (
                    <RenderMarkdown markdown={selectedPost.contentMarkdown} />
                  ) : (
                    <div className="prose prose-slate max-w-none text-sm leading-relaxed text-brand-on-surface font-sans">
                      <p>No content available.</p>
                    </div>
                  )}

                  {/* SUPABASE DISCUSSION & COMMENTS */}
                  <CommentSection
                    postId={selectedPost.id}
                    postTitle={selectedPost.title}
                  />

                </article>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


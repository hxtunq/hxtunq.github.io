/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, List, X } from "lucide-react";
import BlogDirectory from "./BlogDirectory";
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
}: BlogViewProps) {
  const selectedPost = useMemo(() => {
    const cleanPath = currentPath.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
    if (cleanPath.startsWith("post/")) {
      const postId = cleanPath.substring("post/".length);
      return blogPosts.find((p) => p.id === postId) || null;
    }
    return null;
  }, [currentPath]);

  const [mobileTOCOpen, setMobileTOCOpen] = useState(false);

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

  const scrollToSection = (id: string) => {
    setActiveTOCSection(id);
    const element = document.getElementById(id);
    if (element) {
      const yOffset = -84;
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  useEffect(() => {
    if (selectedPost && !window.location.hash) {
      window.scrollTo({ top: 0 });
    }
    setMobileTOCOpen(false);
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

  useEffect(() => {
    if (!selectedPost || tocItems.length === 0) return;

    const handleScroll = () => {
      const headerThreshold = 130;
      let currentSection = tocItems[0].id;
      for (const item of tocItems) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= headerThreshold) {
          currentSection = item.id;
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
      <AnimatePresence mode="wait">
        {!selectedPost ? (
          <BlogDirectory currentPath={currentPath} navigate={navigate} />
        ) : (
          <motion.div
            key="detail-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="editorial-shell pt-9 md:pt-12 pb-16"
          >
            <div className="max-w-[680px] mx-auto relative">
              {/* Preprint Breadcrumb */}
              <div className="mb-7 flex items-center justify-between gap-4">
                <button
                  onClick={() => navigate("/writing")}
                  className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-brand-secondary hover:text-brand-primary transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>All writing</span>
                </button>

                {tocItems.length > 0 && (
                  <button
                    onClick={() => setMobileTOCOpen((v) => !v)}
                    className="xl:hidden inline-flex items-center gap-1.5 font-mono text-[11px] px-2.5 py-1 border border-brand-surface-highest bg-brand-surface-low rounded text-brand-primary cursor-pointer"
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>Contents</span>
                  </button>
                )}
              </div>

              {/* Compact Collapsible Outline (< xl) */}
              <AnimatePresence>
                {mobileTOCOpen && tocItems.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18 }}
                    className="xl:hidden mb-7 p-4 bg-brand-surface-low border border-brand-surface-highest rounded overflow-hidden"
                  >
                    <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-brand-surface-highest">
                      <span className="font-mono text-[10.5px] uppercase tracking-wider text-brand-secondary">
                        On this page
                      </span>
                      <button
                        onClick={() => setMobileTOCOpen(false)}
                        className="text-brand-secondary hover:text-brand-primary cursor-pointer"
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
                            setMobileTOCOpen(false);
                          }}
                          className={`text-left py-1 text-[12.5px] font-sans cursor-pointer ${
                            item.level === 3 ? "pl-3.5" : ""
                          } ${
                            activeTOCSection === item.id
                              ? "text-brand-primary font-semibold"
                              : "text-brand-secondary"
                          }`}
                        >
                          {item.title}
                        </button>
                      ))}
                    </nav>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Centered Reading Article */}
              <article className="w-full min-w-0">
                <header className="pb-7 mb-7 border-b border-brand-surface-highest">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 font-mono text-[11px] text-brand-secondary mb-3">
                    <div className="flex items-center gap-2 uppercase tracking-wider">
                      <span className="bg-brand-accent/10 text-brand-accent font-medium px-2 py-0.5 rounded text-[10px]">
                        {selectedPost.category}
                      </span>
                      <span>·</span>
                      <span className="normal-case tracking-normal">{selectedPost.date}</span>
                    </div>

                    {selectedPost.tags && selectedPost.tags.length > 0 && (
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {selectedPost.tags.map((tag) => (
                          <button
                            key={tag}
                            onClick={() =>
                              navigate(`/writing/archive?tag=${encodeURIComponent(tag)}`)
                            }
                            className="font-mono text-[11px] text-brand-accent/85 hover:text-brand-accent cursor-pointer"
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <h1 className="font-serif text-[26px] sm:text-[32px] leading-[1.22] font-normal text-brand-primary tracking-tight">
                    {selectedPost.title}
                  </h1>
                </header>

                {selectedPost.contentMarkdown ? (
                  <RenderMarkdown markdown={selectedPost.contentMarkdown} />
                ) : (
                  <p className="font-sans text-sm text-brand-secondary">No content available.</p>
                )}

                <CommentSection postId={selectedPost.id} postTitle={selectedPost.title} />
              </article>

              {/* Right-hand Margin Outline (stays outside centered article on xl+) */}
              {tocItems.length > 0 && (
                <aside className="hidden xl:block absolute left-full ml-10 top-0 bottom-0 w-[200px]">
                  <div className="sticky top-24">
                    <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-brand-secondary mb-3">
                      On this page
                    </div>
                    <nav
                      aria-label="Table of contents"
                      className="border-l border-brand-surface-highest flex flex-col"
                    >
                      {tocItems.map((item) => {
                        const isActive = activeTOCSection === item.id;
                        return (
                          <button
                            key={item.id}
                            onClick={() => scrollToSection(item.id)}
                            className={`text-left py-1.5 pr-2 text-[12px] font-sans leading-snug transition-colors cursor-pointer -ml-px border-l-2 ${
                              item.level === 3 ? "pl-5" : "pl-3"
                            } ${
                              isActive
                                ? "border-brand-accent text-brand-accent font-medium"
                                : "border-transparent text-brand-secondary hover:text-brand-primary"
                            }`}
                          >
                            {item.title}
                          </button>
                        );
                      })}
                    </nav>
                  </div>
                </aside>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React from "react";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { bookItems } from "../lib/book-loader";
import { bookMetadataList } from "../data";
import { blogPosts } from "../lib/blog-loader";
import { notesPosts } from "../lib/notes-loader";
import { parseMarkdown } from "../lib/markdown";
import type { BlogPost, NotesPost } from "../types";

interface IndexViewProps {
  navigate: (path: string) => void;
}

function formatEditorialDate(raw?: string): string {
  if (!raw) return "";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getPostExcerpt(post: BlogPost): string {
  const text =
    post.abstract ||
    parseMarkdown(post.contentMarkdown || "").find((b) => b.type === "paragraph")?.text ||
    "";
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*`_]/g, "")
    .trim();
}

function getNoteSourceLabel(note: NotesPost): { url: string; label: string } | null {
  const url = note.paperPreview || note.urlPreview || note.linkPreview?.url;
  if (!url) return null;
  if (url.includes("doi.org/")) {
    const doi = url.split("doi.org/")[1];
    return { url, label: `doi:${doi}` };
  }
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return { url, label: host };
  } catch {
    return { url, label: "Source" };
  }
}

function stripTrailingPrompt(text: string): string {
  return text
    .replace(/\s*Link\s+(bài báo|buổi JC|bài viết)\s+cho ai quan tâm:\s*$/i, "")
    .replace(/[*`_]/g, "")
    .trim();
}

export default function IndexView({ navigate }: IndexViewProps) {
  const recentPosts = blogPosts.slice(0, 4);
  const recentReadings = notesPosts.slice(0, 3);

  return (
    <div className="w-full">
      <div className="editorial-shell pt-10 md:pt-14 pb-8">
        {/* Masthead / Abstract */}
        <header className="max-w-[700px] pb-10 md:pb-12">
          <h1 className="font-serif text-[26px] sm:text-[32px] leading-[1.24] font-normal text-brand-primary tracking-tight">
            Document archives, technical analyses, and literature reading logs in{" "}
            <span className="italic text-brand-accent">bioinformatics &amp; microbiology</span>.
          </h1>
        </header>

        {/* § 01 — PROJECTS & COMPENDIA (Quarto Volumes) */}
        <section className="border-t border-brand-surface-highest py-9 md:py-11 editorial-grid">
          <aside className="flex items-baseline justify-between gap-3 mb-3 md:mb-0 md:block md:space-y-1.5">
            <div className="flex items-baseline gap-2.5 md:block md:space-y-1.5">
              <div className="font-serif text-[22px] md:text-[26px] leading-none text-brand-accent tabular-nums">01</div>
              <h2 className="font-serif text-[19px] font-medium text-brand-primary leading-snug">
                Documents
              </h2>
            </div>
            <div className="md:pt-1 shrink-0">
              <button
                onClick={() => navigate("/documents")}
                className="font-mono text-[11px] text-brand-accent hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>All documents</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </aside>

          <div className="divide-y divide-brand-surface-highest/80">
            {bookItems.map((book) => {
              const firstChapter = book.chapters[0];
              const target = `/documents/${book.id}${firstChapter ? `/${firstChapter.id}` : ""}`;
              return (
                <article key={book.id} className="py-4 first:pt-0 last:pb-0 group">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                    <button
                      onClick={() => navigate(target)}
                      className="text-left font-serif text-[19px] sm:text-[20px] font-medium text-brand-primary group-hover:text-brand-accent transition-colors cursor-pointer"
                    >
                      {book.title}
                    </button>
                    {book.language && (
                      <span className="font-mono text-[10.5px] text-brand-secondary shrink-0">{book.language}</span>
                    )}
                  </div>
                  {book.description && (
                    <p className="font-sans text-[13.5px] leading-relaxed text-brand-on-surface-variant mb-2">
                      {book.description}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {book.tags?.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className="font-mono text-[10.5px] text-brand-accent/85"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* § 02 — READING LOG (Annotated Literature & Seminars) */}
        <section className="border-t border-brand-surface-highest py-9 md:py-11 editorial-grid">
          <aside className="flex items-baseline justify-between gap-3 mb-3 md:mb-0 md:block md:space-y-1.5">
            <div className="flex items-baseline gap-2.5 md:block md:space-y-1.5">
              <div className="font-serif text-[22px] md:text-[26px] leading-none text-brand-accent tabular-nums">02</div>
              <h2 className="font-serif text-[19px] font-medium text-brand-primary leading-snug">
                News
              </h2>
            </div>
            <div className="md:pt-1 shrink-0">
              <button
                onClick={() => navigate("/news")}
                className="font-mono text-[11px] text-brand-accent hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>All news ({notesPosts.length})</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </aside>

          <div className="divide-y divide-brand-surface-highest/80">
            {recentReadings.map((note) => {
              const source = getNoteSourceLabel(note);
              const cleanBody = stripTrailingPrompt(note.content);
              return (
                <article key={note.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 font-mono text-[11px] text-brand-secondary">
                    <div className="flex flex-wrap items-center gap-2">
                      <time dateTime={note.createdAt}>{formatEditorialDate(note.createdAt)}</time>
                      {note.tags && note.tags.length > 0 && (
                        <>
                          <span>·</span>
                          <span className="text-brand-accent/90">
                            {note.tags.join(", ")}
                          </span>
                        </>
                      )}
                    </div>
                    {source && (
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-brand-accent hover:underline underline-offset-4"
                      >
                        <span className="truncate max-w-[230px]">{source.label}</span>
                        <ArrowUpRight className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                  </div>
                  <p className="font-sans text-[13.5px] leading-relaxed text-brand-on-surface line-clamp-3">
                    {cleanBody}
                  </p>
                  <button
                    onClick={() => navigate(`/news#${note.id}`)}
                    className="mt-1.5 font-mono text-[11px] text-brand-secondary hover:text-brand-primary cursor-pointer"
                  >
                    Read note →
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* § 03 — ESSAYS & ANALYSES */}
        <section className="border-t border-brand-surface-highest py-9 md:py-11 editorial-grid">
          <aside className="flex items-baseline justify-between gap-3 mb-3 md:mb-0 md:block md:space-y-1.5">
            <div className="flex items-baseline gap-2.5 md:block md:space-y-1.5">
              <div className="font-serif text-[22px] md:text-[26px] leading-none text-brand-accent tabular-nums">03</div>
              <h2 className="font-serif text-[19px] font-medium text-brand-primary leading-snug">
                Writing
              </h2>
            </div>
            <div className="md:pt-1 shrink-0">
              <button
                onClick={() => navigate("/writing")}
                className="font-mono text-[11px] text-brand-accent hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>All writing ({blogPosts.length})</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </aside>

          <div className="divide-y divide-brand-surface-highest/80">
            {recentPosts.map((post) => {
              const readMins = Math.max(
                1,
                Math.ceil((post.contentMarkdown || "").split(/\s+/).length / 200)
              );
              return (
                <article key={post.id} className="py-4 first:pt-0 last:pb-0 group">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-brand-secondary mb-1">
                    <span>{post.date}</span>
                    <span>·</span>
                    <span className="uppercase tracking-wider text-[10px] font-medium text-brand-accent bg-brand-accent/10 px-1.5 py-0.5 rounded">
                      {post.category}
                    </span>
                    <span>·</span>
                    <span>{readMins} min read</span>
                  </div>
                  <h3 className="font-serif text-[18.5px] sm:text-[19.5px] font-medium text-brand-primary leading-snug mb-1.5">
                    <button
                      onClick={() => navigate(`/post/${post.id}`)}
                      className="text-left group-hover:text-brand-accent transition-colors cursor-pointer"
                    >
                      {post.title}
                    </button>
                  </h3>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

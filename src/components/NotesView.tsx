/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React, { useState, useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Link2, Check, X } from "lucide-react";
import { notesPosts } from "../lib/notes-loader";
import { renderInlineStyles } from "../lib/markdown";

const formatEditorialDate = (dateString: string) => {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const detectFirstUrl = (content: string): string | null => {
  const urlRegex = /(https?:\/\/[^\s\)]+)/g;
  const match = content.match(urlRegex);
  if (!match) return null;
  let url = match[0];
  if (url.endsWith(".") || url.endsWith(",") || url.endsWith(";")) {
    url = url.slice(0, -1);
  }
  return url;
};

interface CitationReferenceProps {
  content: string;
  isPaper?: boolean;
  manualPreview?: {
    url: string;
    title?: string;
    description?: string;
    siteName?: string;
    imageUrl?: string;
  };
}

function CitationReference({ content, isPaper, manualPreview }: CitationReferenceProps) {
  const [preview, setPreview] = useState<{
    url: string;
    title: string;
    description: string;
    siteName?: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const targetUrl = manualPreview?.url || detectFirstUrl(content);

  useEffect(() => {
    if (!targetUrl) {
      setPreview(null);
      return;
    }

    if (manualPreview?.title) {
      setPreview({
        url: targetUrl,
        title: manualPreview.title,
        description: manualPreview.description || "",
        siteName: manualPreview.siteName,
      });
      return;
    }

    const cacheKey = `link-preview-v4:${targetUrl}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setPreview({
          url: targetUrl,
          title: manualPreview?.title || parsed.title || "",
          description: manualPreview?.description || parsed.description || "",
          siteName: manualPreview?.siteName || parsed.siteName || "",
        });
        return;
      } catch {
        // ignore cache error
      }
    }

    const isYouTube = targetUrl.includes("youtube.com") || targetUrl.includes("youtu.be");
    if (isYouTube) {
      setLoading(true);
      fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(targetUrl)}&format=json`)
        .then((res) => res.json())
        .then((oembed) => {
          const cleanAuthor = (oembed.author_name || "")
            .replace(/\s*•\s*YouTube/gi, "")
            .trim();
          const parsedData = {
            url: targetUrl,
            title: manualPreview?.title || oembed.title || "Recorded Seminar / Discussion",
            description: manualPreview?.description || "",
            siteName: manualPreview?.siteName || cleanAuthor || "YouTube",
          };
          localStorage.setItem(cacheKey, JSON.stringify(parsedData));
          setPreview(parsedData);
        })
        .catch(() => {
          setPreview({
            url: targetUrl,
            title: manualPreview?.title || "Recorded Seminar / Discussion",
            description: "",
            siteName: "YouTube",
          });
        })
        .finally(() => setLoading(false));
      return;
    }

    setLoading(true);
    fetch(`https://api.microlink.io?url=${encodeURIComponent(targetUrl)}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.status === "success" && json.data) {
          const data = json.data;
          const parsedData = {
            url: targetUrl,
            title: manualPreview?.title || data.title || targetUrl,
            description: manualPreview?.description || data.description || "",
            siteName:
              manualPreview?.siteName ||
              data.publisher ||
              new URL(targetUrl).hostname.replace(/^www\./, ""),
          };
          localStorage.setItem(cacheKey, JSON.stringify(parsedData));
          setPreview(parsedData);
        } else {
          throw new Error("Microlink fetch unsuccessful");
        }
      })
      .catch(() => {
        let host = "External Reference";
        try {
          host = new URL(targetUrl).hostname.replace(/^www\./, "");
        } catch {
          // ignore
        }
        setPreview({
          url: targetUrl,
          title: manualPreview?.title || targetUrl,
          description: "",
          siteName: manualPreview?.siteName || host,
        });
      })
      .finally(() => setLoading(false));
  }, [targetUrl, manualPreview]);

  if (!targetUrl) return null;

  const doiLabel = targetUrl.includes("doi.org/")
    ? `DOI: ${targetUrl.split("doi.org/")[1]}`
    : targetUrl.replace(/^https?:\/\/(www\.)?/, "");

  if (loading) {
    return (
      <div className="mt-3.5 border-l-2 border-brand-surface-highest bg-brand-surface-low/50 px-4 py-2.5 font-mono text-[11px] text-brand-secondary">
        Resolving reference ({doiLabel})…
      </div>
    );
  }

  const venue = (preview?.siteName || (isPaper ? "Publication" : "Reference"))
    .replace(/\s*•\s*YouTube/gi, "")
    .trim();

  return (
    <a
      href={targetUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-4 block border-l-2 border-brand-accent bg-brand-accent/[0.045] backdrop-blur-[2px] hover:bg-brand-accent/[0.08] px-4 py-3 transition-colors group"
    >
      <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-brand-secondary mb-1">
        <span>{venue}</span>
        <span className="inline-flex items-center gap-1 text-brand-accent group-hover:underline">
          <span>{isPaper ? "Read paper" : "Open source"}</span>
          <ArrowUpRight className="w-3 h-3" />
        </span>
      </div>
      {preview?.title && (
        <div className="font-serif text-[15.5px] sm:text-[16px] font-medium text-brand-primary leading-snug group-hover:text-brand-accent transition-colors">
          {preview.title}
        </div>
      )}
      <div className="font-mono text-[11px] text-brand-secondary/80 truncate mt-1">
        {doiLabel}
      </div>
    </a>
  );
}

export default function NotesView() {
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Scroll to hash anchor when navigated via /news#note-1
  useEffect(() => {
    if (!window.location.hash) return;
    const id = decodeURIComponent(window.location.hash.slice(1));
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
    return () => window.clearTimeout(timer);
  }, []);

  const allTopics = useMemo(() => {
    const counts = new Map<string, number>();
    notesPosts.forEach((post) => {
      post.tags?.forEach((tag) => {
        const clean = tag.trim();
        if (clean) counts.set(clean, (counts.get(clean) || 0) + 1);
      });
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, []);

  const filteredPosts = useMemo(() => {
    if (!selectedTopic) return notesPosts;
    return notesPosts.filter((p) =>
      p.tags?.some((t) => t.trim().toLowerCase() === selectedTopic.toLowerCase())
    );
  }, [selectedTopic]);

  const handleCopyLink = async (id: string) => {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/news#${id}`
        : `https://hxtunq.github.io/news#${id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error("Failed to copy link:", err);
    }
  };

  return (
    <section className="w-full">
      <div className="editorial-shell pt-10 md:pt-14 pb-12">
        {/* Page Header */}
        <header className="max-w-[680px] pb-8">
          <h1 className="font-serif text-[28px] sm:text-[34px] font-normal text-brand-primary tracking-tight">
            News
          </h1>
        </header>

        {/* Topic Filter Strip */}
        {allTopics.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pb-7 border-b border-brand-surface-highest">
            <span className="w-full sm:w-auto font-mono text-[10.5px] uppercase tracking-wider text-brand-secondary sm:mr-1.5">
              Topic:
            </span>
            <button
              onClick={() => setSelectedTopic(null)}
              className={`flex-auto sm:flex-initial text-center px-2.5 py-1 rounded-full text-[12px] font-sans transition-colors cursor-pointer ${
                selectedTopic === null
                  ? "bg-brand-accent text-brand-accent-ink font-medium"
                  : "bg-brand-surface-low text-brand-on-surface-variant hover:text-brand-accent hover:bg-brand-accent/10"
              }`}
            >
              All <span className="font-mono text-[10.5px] opacity-80 ml-0.5">{notesPosts.length}</span>
            </button>
            {allTopics.map(([topic, count]) => {
              const active = selectedTopic === topic;
              return (
                <button
                  key={topic}
                  onClick={() => setSelectedTopic(active ? null : topic)}
                  className={`flex-auto sm:flex-initial text-center px-2.5 py-1 rounded-full text-[12px] font-sans transition-colors cursor-pointer ${
                    active
                      ? "bg-brand-accent text-brand-accent-ink font-medium"
                      : "bg-brand-surface-low text-brand-on-surface-variant hover:text-brand-accent hover:bg-brand-accent/10"
                  }`}
                >
                  {topic} <span className="font-mono text-[10.5px] opacity-80 ml-0.5">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Editorial Entries with Margin Sidenotes */}
        <div className="divide-y divide-brand-surface-highest">
          {filteredPosts.map((post) => {
            const idMatch = post.id.match(/(\d+)$/);
            const entryNumber = idMatch
              ? parseInt(idMatch[1], 10)
              : notesPosts.length - notesPosts.findIndex((p) => p.id === post.id);
            const paddedNum = String(entryNumber).padStart(2, "0");

            return (
              <article
                key={post.id}
                id={post.id}
                className="py-8 md:py-10 editorial-grid scroll-mt-20"
              >
                {/* Left Margin Column: Entry Number, Date, Tags, Permalink */}
                <aside className="space-y-2">
                  <div className="flex md:flex-col items-baseline justify-between gap-2">
                    <span className="font-serif text-[16px] font-medium text-brand-accent md:leading-[25.4px] tabular-nums">
                      № {paddedNum}
                    </span>
                    <time
                      dateTime={post.createdAt}
                      className="font-mono text-[11.5px] text-brand-primary tabular-nums"
                    >
                      {formatEditorialDate(post.createdAt)}
                    </time>
                  </div>

                  <div className="pt-1 hidden md:block">
                    <button
                      onClick={() => handleCopyLink(post.id)}
                      className="inline-flex items-center gap-1 font-mono text-[10.5px] text-brand-secondary/75 hover:text-brand-primary transition-colors cursor-pointer"
                      title="Copy permalink to this note"
                    >
                      {copiedId === post.id ? (
                        <>
                          <Check className="w-3 h-3 text-brand-accent" />
                          <span className="text-brand-accent">Copied</span>
                        </>
                      ) : (
                        <>
                          <Link2 className="w-3 h-3" />
                          <span>Permalink</span>
                        </>
                      )}
                    </button>
                  </div>
                </aside>

                {/* Main Commentary & Bibliographic Reference */}
                <div className="min-w-0">
                  <div className="font-sans text-[14.5px] leading-[1.75] text-brand-on-surface text-justify break-words space-y-3">
                    {post.content
                      .split(/\n\s*\n/)
                      .filter(Boolean)
                      .map((para, idx) => (
                        <p key={idx}>{renderInlineStyles(para.trim())}</p>
                      ))}
                  </div>

                  {post.imageUrl && (
                    <figure
                      className="mt-4 overflow-hidden border border-brand-surface-highest bg-brand-surface-low cursor-pointer group"
                      onClick={() => setLightboxUrl(post.imageUrl!)}
                    >
                      <img
                        src={post.imageUrl}
                        alt="Figure attachment"
                        className="w-full max-h-[360px] object-cover object-center group-hover:opacity-95 transition-opacity"
                        loading="lazy"
                      />
                    </figure>
                  )}

                  {post.paperPreview && (
                    <CitationReference
                      content=""
                      isPaper
                      manualPreview={{ url: post.paperPreview }}
                    />
                  )}

                  {post.urlPreview && !post.paperPreview && (
                    <CitationReference
                      content=""
                      manualPreview={{
                        url: post.urlPreview,
                        title: post.linkPreview?.title,
                        description: post.linkPreview?.description,
                        siteName: post.linkPreview?.siteName,
                        imageUrl: post.linkPreview?.imageUrl,
                      }}
                    />
                  )}

                  {!post.paperPreview && !post.urlPreview && (
                    <CitationReference content={post.content} manualPreview={post.linkPreview} />
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Lightbox Modal for full-size figure */}
      <AnimatePresence>
        {lightboxUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 cursor-pointer"
            onClick={() => setLightboxUrl(null)}
          >
            <button
              onClick={() => setLightboxUrl(null)}
              aria-label="Close figure preview"
              className="absolute top-4 right-4 z-[60] text-white/70 hover:text-white transition-colors bg-white/10 hover:bg-white/20 rounded-full p-2 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <motion.img
              initial={{ scale: 0.96 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.96 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              src={lightboxUrl}
              alt="Full size figure"
              className="max-w-[90vw] max-h-[90vh] object-contain shadow-2xl cursor-default"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

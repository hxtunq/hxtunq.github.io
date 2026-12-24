/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React, { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { blogPosts } from "../lib/blog-loader";
import { parseMarkdown } from "../lib/markdown";
import type { BlogPost } from "../types";

interface Props {
  currentPath: string;
  navigate: (path: string, options?: { replace?: boolean }) => void;
}

export function BlogSectionNav({
  currentPath,
  navigate,
}: Pick<Props, "currentPath" | "navigate">) {
  const active = currentPath.startsWith("/writing/archive") ? "archive" : "blog";
  return (
    <nav className="inline-flex items-center gap-1.5 font-mono text-[12px]" aria-label="Writing views">
      {[
        { key: "blog", label: "Recent", path: "/writing" },
        { key: "archive", label: "Index & Filter", path: "/writing/archive" },
      ].map(({ key, label, path }) => (
        <a
          key={key}
          href={path}
          aria-current={active === key ? "page" : undefined}
          onClick={(event) => {
            if (
              !event.ctrlKey &&
              !event.metaKey &&
              !event.shiftKey &&
              !event.altKey &&
              event.button === 0
            ) {
              event.preventDefault();
              navigate(path);
            }
          }}
          className={`px-3 py-1 rounded-full transition-colors ${
            active === key
              ? "bg-brand-accent/10 text-brand-accent font-medium"
              : "text-brand-secondary hover:text-brand-primary hover:bg-brand-surface-low/70"
          }`}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}

function postDate(post: BlogPost) {
  const iso = post.yamlHeader?.match(/^date:\s*"([^"]+)"/m)?.[1];
  const value = iso || post.date;
  const calendarDate = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const date = calendarDate
    ? new Date(Number(calendarDate[1]), Number(calendarDate[2]) - 1, Number(calendarDate[3]))
    : new Date(value);
  return {
    year: Number.isNaN(date.getTime()) ? "Undated" : String(date.getFullYear()),
    // Day/month, used by the Index & Filter list
    short: Number.isNaN(date.getTime())
      ? post.date
      : `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`,
    iso,
  };
}

function postExcerpt(post: BlogPost) {
  const text =
    post.abstract ||
    parseMarkdown(post.contentMarkdown || "").find((block) => block.type === "paragraph")?.text ||
    "";
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*`_]/g, "");
}

function PostLink({
  post,
  navigate,
  children,
  className,
}: {
  post: BlogPost;
  navigate: Props["navigate"];
  children: ReactNode;
  className?: string;
}) {
  const path = `/post/${post.id}`;
  return (
    <a
      className={className}
      href={path}
      title={post.title}
      onClick={(event) => {
        if (
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey &&
          !event.altKey &&
          event.button === 0
        ) {
          event.preventDefault();
          navigate(path);
        }
      }}
    >
      {children}
    </a>
  );
}

export default function BlogDirectory({ currentPath, navigate }: Props) {
  const isArchive = currentPath.startsWith("/writing/archive");
  const params = new URLSearchParams(currentPath.split("?")[1]?.split("#")[0] || "");
  const query = params.get("q") || "";
  const tag = params.get("tag");
  const year = params.get("year");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [currentPath, query, tag, year]);

  const setFilter = (key: "tag" | "year" | "q", value: string | null, replace = false) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    navigate(`/writing/archive${next.size ? `?${next}` : ""}`, { replace });
  };
  const setQuery = (value: string) => setFilter("q", value || null, true);
  const setTag = (value: string | null) => setFilter("tag", value);
  const setYear = (value: string | null) => setFilter("year", value);

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    blogPosts.forEach((post) =>
      post.tags.forEach((value) => counts.set(value, (counts.get(value) || 0) + 1))
    );
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, []);

  const years = useMemo(
    () => [...new Set(blogPosts.map((post) => postDate(post).year))].sort().reverse(),
    []
  );

  const filtered = blogPosts.filter(
    (post) =>
      (!year || postDate(post).year === year) &&
      (!tag || post.tags.includes(tag)) &&
      `${post.title} ${post.abstract} ${post.tags.join(" ")} ${post.author || ""} ${
        post.contentMarkdown || ""
      }`
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase())
  );

  const groups = years
    .map((value) => ({
      year: value,
      posts: filtered.filter((post) => postDate(post).year === value),
    }))
    .filter((group) => group.posts.length);

  const pages = Math.max(1, Math.ceil(blogPosts.length / 10));

  return (
    <div className="editorial-shell pt-10 md:pt-14 pb-12">
      {/* Editorial Masthead */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-brand-surface-highest">
        <div className="max-w-[640px]">
          <h1 className="font-serif text-[28px] sm:text-[34px] font-normal text-brand-primary tracking-tight">
            Writing
          </h1>
        </div>
        <BlogSectionNav currentPath={currentPath} navigate={navigate} />
      </header>

      {isArchive ? (
        <div className="pt-8 space-y-8">
          {/* Search & Tag/Year Filters */}
          <div className="space-y-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-brand-secondary absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="archive-search"
                type="search"
                placeholder="Filter writing by keyword…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full bg-brand-surface-low border border-brand-surface-highest focus:border-brand-primary outline-none pl-9 pr-8 py-2 text-[13.5px] font-sans text-brand-on-surface rounded-xs"
              />
              {query && (
                <button
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-secondary hover:text-brand-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-brand-secondary mr-1">
                Year:
              </span>
              {years.map((value) => (
                <button
                  key={value}
                  aria-pressed={year === value}
                  onClick={() => setYear(year === value ? null : value)}
                  className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-mono cursor-pointer transition-colors ${
                    year === value
                      ? "bg-brand-accent text-brand-accent-ink font-medium"
                      : "bg-brand-surface-low text-brand-on-surface-variant hover:text-brand-accent hover:bg-brand-accent/10"
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>

            {tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-brand-secondary mr-1">
                  Topic:
                </span>
                {tags.map(([value, count]) => (
                  <button
                    key={value}
                    aria-pressed={tag === value}
                    onClick={() => setTag(tag === value ? null : value)}
                    className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-sans cursor-pointer transition-colors ${
                      tag === value
                        ? "bg-brand-accent text-brand-accent-ink font-medium"
                        : "bg-brand-surface-low text-brand-on-surface-variant hover:text-brand-accent hover:bg-brand-accent/10"
                    }`}
                  >
                    #{value} <span className="font-mono text-[10px] opacity-70">{count}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Year Groups */}
          <div className="divide-y divide-brand-surface-highest">
            {groups.map((group) => (
              <section key={group.year} className="py-7 first:pt-2 editorial-grid">
                <aside className="flex items-baseline justify-between mb-2 md:mb-0 md:block">
                  <h2 className="font-serif text-[24px] md:text-[26px] leading-none text-brand-accent md:mb-1">{group.year}</h2>
                  <span className="font-mono text-[11px] text-brand-secondary">
                    {group.posts.length} {group.posts.length === 1 ? "entry" : "entries"}
                  </span>
                </aside>
                <ul className="divide-y divide-brand-surface-highest/60">
                  {group.posts.map((post) => (
                    <li
                      key={post.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-baseline gap-4 justify-between"
                    >
                      <div className="flex items-baseline gap-3.5 min-w-0">
                        <time
                          dateTime={postDate(post).iso}
                          className="font-mono text-[11.5px] text-brand-secondary tabular-nums shrink-0"
                        >
                          {postDate(post).short}
                        </time>
                        <PostLink
                          post={post}
                          navigate={navigate}
                          className="font-serif text-[16.5px] text-brand-primary hover:text-brand-accent transition-colors truncate"
                        >
                          {post.title}
                        </PostLink>
                      </div>
                      <div className="hidden sm:flex items-center gap-2 shrink-0">
                        {post.tags.slice(0, 3).map((value) => (
                          <button
                            key={value}
                            onClick={() => setTag(value)}
                            className="font-mono text-[10.5px] text-brand-accent/80 hover:text-brand-accent cursor-pointer"
                          >
                            #{value}
                          </button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {!filtered.length && (
            <div className="py-12 text-center font-sans text-sm text-brand-secondary">
              No matching posts found.
            </div>
          )}
        </div>
      ) : (
        <div className="divide-y divide-brand-surface-highest">
          {blogPosts.slice((page - 1) * 10, page * 10).map((post) => {
            const readMins = Math.max(
              1,
              Math.ceil((post.contentMarkdown || "").split(/\s+/).length / 200)
            );
            return (
              <article
                key={post.id}
                className="py-8 md:py-9 grid grid-cols-1 md:grid-cols-[150px_minmax(0,1fr)] gap-3 md:gap-6 group"
              >
                <aside className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 md:block md:space-y-1 font-mono text-[11px] text-brand-secondary">
                  <div className="text-brand-primary tabular-nums">{post.date}</div>
                  <span className="md:hidden text-brand-surface-highest">·</span>
                  <div className="uppercase tracking-wider text-[10px] font-medium text-brand-accent">
                    {post.category}
                  </div>
                  <span className="md:hidden text-brand-surface-highest">·</span>
                  <div>{readMins} min read</div>
                </aside>

                <div className="min-w-0 space-y-2.5">
                  <h2 className="font-serif text-[18.5px] sm:text-[20px] font-medium leading-snug text-brand-primary">
                    <PostLink
                      post={post}
                      navigate={navigate}
                      className="group-hover:text-brand-accent transition-colors"
                    >
                      {post.title}
                    </PostLink>
                  </h2>
                </div>
              </article>
            );
          })}

          {!blogPosts.length && (
            <div className="py-12 text-center font-sans text-sm text-brand-secondary">
              New posts will appear here.
            </div>
          )}

          {pages > 1 && (
            <nav
              className="pt-8 flex justify-center items-center gap-6 font-mono text-[12px]"
              aria-label="Essay pages"
            >
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="text-brand-accent disabled:opacity-35 cursor-pointer"
              >
                ← Previous
              </button>
              <span className="text-brand-secondary">
                {page} / {pages}
              </span>
              <button
                disabled={page === pages}
                onClick={() => setPage(page + 1)}
                className="text-brand-accent disabled:opacity-35 cursor-pointer"
              >
                Next →
              </button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}

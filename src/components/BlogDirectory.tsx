import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowRight, CalendarDays, Clock3, Search, X } from "lucide-react";
import { blogPosts } from "../lib/blog-loader";
import { parseMarkdown } from "../lib/markdown";
import type { BlogPost } from "../types";

interface Props {
  currentPath: string;
  navigate: (path: string, options?: { replace?: boolean }) => void;
}

export function BlogSectionNav({ currentPath, navigate }: Pick<Props, "currentPath" | "navigate">) {
  const active = currentPath.startsWith("/blog/moments") ? "moments" : currentPath.startsWith("/blog/archive") ? "archive" : "blog";
  return (
    <nav className="blog-section-nav" aria-label="Blog sections">
      {[
        { key: "blog", label: "Blog", path: "/blog" },
        { key: "moments", label: "Moments", path: "/blog/moments" },
        { key: "archive", label: "Archive", path: "/blog/archive" },
      ].map(({ key, label, path }) => (
        <a key={key} href={path} aria-current={active === key ? "page" : undefined}
          onClick={(event) => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); navigate(path); } }}>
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
    short: Number.isNaN(date.getTime()) ? post.date : `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
    iso,
  };
}

function postExcerpt(post: BlogPost) {
  const text = post.abstract || parseMarkdown(post.contentMarkdown || "").find(block => block.type === "paragraph")?.text || "";
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*`_]/g, "");
}

function PostLink({ post, navigate, children, className }: { post: BlogPost; navigate: Props["navigate"]; children: ReactNode; className?: string }) {
  const path = `/post/${post.id}`;
  return <a className={className} href={path} title={post.title} onClick={(event) => {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); navigate(path); }
  }}>{children}</a>;
}

export default function BlogDirectory({ currentPath, navigate }: Props) {
  const isArchive = currentPath.startsWith("/blog/archive");
  const isMoments = currentPath.startsWith("/blog/moments");
  const params = new URLSearchParams(currentPath.split("?")[1]?.split("#")[0] || "");
  const query = params.get("q") || "";
  const tag = params.get("tag");
  const year = params.get("year");
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [currentPath, query, tag, year]);
  const setFilter = (key: "tag" | "year" | "q", value: string | null, replace = false) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    navigate(`/blog/archive${next.size ? `?${next}` : ""}`, { replace });
  };
  const setQuery = (value: string) => setFilter("q", value || null, true);
  const setTag = (value: string | null) => setFilter("tag", value);
  const setYear = (value: string | null) => setFilter("year", value);
  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    blogPosts.forEach(post => post.tags.forEach(value => counts.set(value, (counts.get(value) || 0) + 1)));
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, []);
  const years = useMemo(() => [...new Set(blogPosts.map(post => postDate(post).year))].sort().reverse(), []);
  const filtered = blogPosts.filter(post => (!year || postDate(post).year === year)
    && (!tag || post.tags.includes(tag))
    && `${post.title} ${post.abstract} ${post.tags.join(" ")} ${post.author || ""} ${post.contentMarkdown || ""}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const groups = years.map(value => ({ year: value, posts: filtered.filter(post => postDate(post).year === value) })).filter(group => group.posts.length);
  const pages = Math.max(1, Math.ceil(blogPosts.length / 10));

  if (isMoments) return <section className="blog-scaffold blog-directory min-h-[45vh]" aria-label="Moments"><h1 className="sr-only">Moments</h1></section>;

  return (
    <div className="blog-scaffold blog-directory">
      {isArchive ? <>
        <h1 className="sr-only">Archive</h1>
        <div className="blog-card archive-search">
          <label htmlFor="archive-search" className="sr-only">Search archived posts</label>
          <Search size={19} aria-hidden="true" />
          <input id="archive-search" type="search" placeholder="Search posts…" value={query} onChange={event => setQuery(event.target.value)} />
          {query && <button aria-label="Clear search" onClick={() => setQuery("")}><X size={17} /></button>}
        </div>
        <section className="blog-card archive-filters" aria-label="Archive filters">
          <div className="archive-chips archive-years" role="group" aria-label="Years">
            {years.map(value => <button key={value} aria-pressed={year === value} onClick={() => setYear(year === value ? null : value)}>{value}<span>{blogPosts.filter(post => postDate(post).year === value).length}</span></button>)}
          </div>
          <div className="archive-chips" role="group" aria-label="Tags">
            {tags.map(([value, count]) => <button key={value} aria-pressed={tag === value} onClick={() => setTag(tag === value ? null : value)}>{value}<span>{count}</span></button>)}
          </div>
        </section>
        <div className="sr-only" role="status">{filtered.length} results</div>
        {groups.map(group => <section className="blog-card archive-year" key={group.year}>
          <h2>{group.year}<span>{group.posts.length}</span></h2>
          <ul>{group.posts.map(post => <li key={post.id}>
            <time dateTime={postDate(post).iso}>{postDate(post).short}</time>
            <div className="archive-entry"><PostLink post={post} navigate={navigate} className="archive-entry-title">{post.title}</PostLink>
              <div className="archive-entry-tags">{post.tags.map(value => <button key={value} onClick={() => setTag(value)}>#{value}</button>)}</div>
            </div>
          </li>)}</ul>
        </section>)}
        {!filtered.length && <div className="blog-card blog-empty">No posts found.</div>}
      </> : <>
        <h1 className="sr-only">Blog</h1>
        {blogPosts.slice((page - 1) * 10, page * 10).map(post => <article className={`blog-card blog-post-card ${post.imageUrl ? "blog-post-with-cover" : ""}`} key={post.id}>
          <div className="blog-post-content">
            <div className="blog-post-meta"><span><CalendarDays size={14} /><time dateTime={postDate(post).iso}>{post.date}</time></span><span><Clock3 size={14} />{Math.max(1, Math.ceil((post.contentMarkdown || "").split(/\s+/).length / 200))} min read</span></div>
            <h2><PostLink post={post} navigate={navigate}>{post.title}</PostLink></h2>
            <p hidden>{postExcerpt(post)}</p>
            <div className="blog-post-footer"><span>{post.category}</span><PostLink post={post} navigate={navigate}>Read more <ArrowRight size={15} /></PostLink></div>
          </div>
          {post.imageUrl && <PostLink post={post} navigate={navigate} className="blog-post-cover"><img src={post.imageUrl} alt={post.caption || post.title} loading="lazy" /></PostLink>}
        </article>)}
        {!blogPosts.length && <div className="blog-card blog-empty"><h1>Blog</h1><p>New posts will appear here.</p></div>}
        {pages > 1 && <nav className="blog-pagination" aria-label="Blog pages"><button disabled={page === 1} onClick={() => setPage(page - 1)}>← Previous</button><span>{page} / {pages}</span><button disabled={page === pages} onClick={() => setPage(page + 1)}>Next →</button></nav>}
      </>}
    </div>
  );
}

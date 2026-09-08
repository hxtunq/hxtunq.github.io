/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { BlogPost } from "../types";

/**
 * Parses YAML frontmatter from a raw markdown string.
 * Returns the parsed key-value pairs and the remaining markdown body.
 */
function parseFrontmatter(raw: string): { meta: Record<string, unknown>; body: string } {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("---")) {
    return { meta: {}, body: trimmed };
  }

  const endIndex = trimmed.indexOf("---", 3);
  if (endIndex === -1) {
    return { meta: {}, body: trimmed };
  }

  const yamlBlock = trimmed.slice(3, endIndex).trim();
  const body = trimmed.slice(endIndex + 3).trim();
  const meta: Record<string, unknown> = {};

  let currentKey = "";
  let currentValue = "";
  let inMultiLine = false;

  const lines = yamlBlock.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Handle multi-line block scalar (|)
    if (inMultiLine) {
      // If this line starts a new key at root level, stop multi-line
      if (/^[a-zA-Z_][\w]*\s*:/.test(line)) {
        meta[currentKey] = currentValue.trim();
        inMultiLine = false;
        // Fall through to process this line as a new key
      } else {
        currentValue += (currentValue ? "\n" : "") + line.replace(/^  /, "");
        continue;
      }
    }

    // Skip whole-line comments
    if (/^\s*#/.test(line)) continue;

    const match = line.match(/^([a-zA-Z_][\w]*)\s*:\s*(.*)/);
    if (!match) continue;

    const key = match[1];
    let value = match[2].trim();

    // Multi-line block scalar indicator
    if (value === "|") {
      currentKey = key;
      currentValue = "";
      inMultiLine = true;
      continue;
    }

    // Parse JSON-style arrays: ["a", "b", "c"]
    if (value.startsWith("[") && value.includes("]")) {
      const endBracket = value.lastIndexOf("]");
      const arrayPart = value.slice(0, endBracket + 1);
      try {
        meta[key] = JSON.parse(arrayPart);
      } catch {
        meta[key] = arrayPart
          .slice(1, -1)
          .split(",")
          .map((s) => s.trim().replace(/^["']|["']$/g, ""));
      }
      continue;
    }

    // Quoted strings: preserve all characters inside quotes (including #)
    if (value.startsWith('"')) {
      const closingQuote = value.lastIndexOf('"');
      if (closingQuote > 0) {
        meta[key] = value.slice(1, closingQuote);
        continue;
      }
    } else if (value.startsWith("'")) {
      const closingQuote = value.lastIndexOf("'");
      if (closingQuote > 0) {
        meta[key] = value.slice(1, closingQuote);
        continue;
      }
    }

    // Unquoted values: strip inline comments
    value = value.replace(/\s+#.*$/, "").trim();
    if (value.toLowerCase() === "true") {
      meta[key] = true;
    } else if (value.toLowerCase() === "false") {
      meta[key] = false;
    } else {
      meta[key] = value;
    }
  }

  // Flush remaining multi-line value
  if (inMultiLine && currentKey) {
    meta[currentKey] = currentValue.trim();
  }

  return { meta, body };
}

/**
 * Reconstructs the YAML header display string from frontmatter metadata.
 */
function buildYamlHeader(meta: Record<string, unknown>): string {
  const displayKeys = ["title", "date", "author", "tags", "status", "language", "toc"];
  const lines = ["---"];

  for (const key of displayKeys) {
    if (meta[key] === undefined) continue;
    const val = meta[key];
    if (Array.isArray(val)) {
      lines.push(`${key}: [${val.join(", ")}]`);
    } else {
      lines.push(`${key}: "${val}"`);
    }
  }

  lines.push("---");
  return lines.join("\n");
}

/**
 * Auto-discover all markdown files in /content/blog/ at build time
 * and convert them to BlogPost objects.
 *
 * To add a new blog post, simply create a new .md file in content/blog/
 * with proper YAML frontmatter. No TypeScript changes needed.
 */
const markdownModules = import.meta.glob("/content/blog/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
});

const posts: BlogPost[] = [];
const seenIds = new Set<string>();

for (const [filePath, raw] of Object.entries(markdownModules)) {
  const { meta, body } = parseFrontmatter(raw as string);

  // Skip draft or unpublished posts
  if (meta.status !== undefined && meta.status !== "Published") {
    continue;
  }

  const fileSlug = filePath
    .replace(/^.*[\\/]/, "")
    .replace(/\.md$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");

  let postId = (meta.id as string)?.trim() || fileSlug;
  if (seenIds.has(postId)) {
    postId = `${postId}-${fileSlug}`;
  }
  if (seenIds.has(postId)) {
    postId = `${postId}-${posts.length + 1}`;
  }
  seenIds.add(postId);

  const post: BlogPost = {
    id: postId,
    category: (meta.category as BlogPost["category"]) || "METHODOLOGY",
    date: (meta.dateDisplay as string) || (meta.date as string) || "",
    title: (meta.title as string) || "Untitled",
    abstract: (meta.abstract as string) || "",
    tags: Array.isArray(meta.tags)
      ? (meta.tags as string[])
      : typeof meta.tags === "string"
      ? (meta.tags as string).split(",").map((t) => t.trim()).filter(Boolean)
      : [],
    yamlHeader: buildYamlHeader(meta),
    contentMarkdown: body,
    // Optional featured-post fields
    imageUrl: (meta.imageUrl as string) || undefined,
    caption: (meta.caption as string) || undefined,
    quote: (meta.quote as string) || undefined,
    quoteAuthor: (meta.quoteAuthor as string) || undefined,
    detailedCodeBlock: (meta.detailedCodeBlock as string) || undefined,
    language: (meta.language as string) || (meta.lang as string) || "English",
    author: (meta.author as string) || undefined,
    toc: typeof meta.toc === "boolean" ? meta.toc : meta.toc === "true" ? true : meta.toc === "false" ? false : undefined,
  };

  posts.push(post);
}

// Sort by date descending (newest first)
posts.sort((a, b) => {
  const dateA = new Date(extractISODate(a) || 0).getTime();
  const dateB = new Date(extractISODate(b) || 0).getTime();
  return dateB - dateA;
});

function extractISODate(post: BlogPost): string {
  // Try to extract ISO date from yamlHeader
  const match = post.yamlHeader?.match(/date:\s*"([^"]+)"/);
  return match?.[1] || "";
}

export const blogPosts: BlogPost[] = posts;

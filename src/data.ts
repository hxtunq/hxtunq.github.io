/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { SelectedPublication, ResearchFocusItem, BookMetadata } from "./types";

export const focusItems: ResearchFocusItem[] = [
  {
    id: "focus-1",
    title: "Microbiology",
    description: "",
    iconName: "microscope"
  },
  {
    id: "focus-2",
    title: "Multi-Omics Science",
    description: "",
    iconName: "dna"
  },
  {
    id: "focus-3",
    title: "Astrobiology",
    description: "",
    iconName: "orbit"
  },
  {
    id: "focus-4",
    title: "Biological Circuit Design",
    description: "",
    iconName: "circuit-board"
  }
];

export const selectedPublications: SelectedPublication[] = [];

export const bookMetadataList: BookMetadata[] = [
  // --- PROJECTS ---
  {
    id: "genomic-variant-analysis",
    title: "Genomic Variant Analysis",
    description: "",
    iconName: "biotech",
    category: "projects",
    language: "Vietnamese",
    typeLabel: "Case Study & Hands-on Guide",
    tags: ["genomics"],
    published: false,
  },
  {
    id: "halophilic-microbiota-vietnam",
    title: "Halophilic Microbiota of Vietnam",
    description: "",
    iconName: "scatter_plot",
    category: "projects",
    language: "Vietnamese",
    typeLabel: "Case Study & Hands-on Guide",
    tags: ["metagenomics", "r"],
    published: false,
  },

  // --- TECHNICAL NOTES ---

  // --- RESOURCES ---
  {
    id: "research-skills",
    title: "Research Skills",
    description: "",
    iconName: "insights",
    category: "resources",
    language: "English",
    typeLabel: "Resource & Guide",
    tags: ["methodology"],
    published: false,
  },
  {
    id: "applied-bioinformatics",
    title: "Applied Bioinformatics",
    description: "",
    iconName: "biotech",
    category: "resources",
    language: "English",
    typeLabel: "Resource & Protocols",
    tags: ["multi-omics", "nextflow"],
    published: false,
  },
  {
    id: "data-science",
    title: "Khoa học Dữ liệu Sinh học",
    description: "Tổng hợp tài liệu tham khảo về Bash, R, Python và thống kê trong Sinh học.",
    iconName: "terminal",
    category: "resources",
    language: "Vietnamese",
    typeLabel: "Resource & Guide",
    tags: ["data-science", "bash", "r", "python", "statistics"],
    published: true,
  }
];

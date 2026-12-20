"use client";

import {
  createHighlighter,
  createJavaScriptRegexEngine,
  type Highlighter,
  type ThemedToken,
} from "shiki";

const OBSIDIAN_THEME = {
  name: "obsidian-terminal",
  type: "dark" as const,
  colors: {
    "editor.background": "#050507",
    "editor.foreground": "#e4e4e7",
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#5a5f6d", fontStyle: "italic" },
    },
    {
      scope: ["keyword", "storage.type", "storage.modifier", "keyword.control"],
      settings: { foreground: "#ffffff", fontStyle: "bold" },
    },
    {
      scope: ["string", "string.quoted"],
      settings: { foreground: "#d4f73e" },
    },
    {
      scope: ["constant.numeric", "constant.language"],
      settings: { foreground: "#fb923c" },
    },
    {
      scope: ["entity.name.function", "support.function", "meta.function-call"],
      settings: { foreground: "#cbd5e1" },
    },
    {
      scope: ["entity.name.type", "support.type", "support.class", "entity.name.class"],
      settings: { foreground: "#93c5fd" },
    },
    {
      scope: ["meta.annotation", "storage.type.annotation", "punctuation.definition.annotation"],
      settings: { foreground: "#fcd34d" },
    },
    {
      scope: ["keyword.operator", "punctuation"],
      settings: { foreground: "#71717a" },
    },
  ],
};

let highlighterPromise: Promise<Highlighter> | null = null;
let cachedHighlighter: Highlighter | null = null;

export function getPhosphorHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: [OBSIDIAN_THEME],
      langs: ["java", "typescript", "javascript", "sql"],
      engine: createJavaScriptRegexEngine(),
    }).then((hl) => {
      cachedHighlighter = hl;
      return hl;
    });
  }
  return highlighterPromise;
}

export function normalizeLanguage(lang: string): "java" | "typescript" | "javascript" | "sql" | "text" {
  const l = lang.trim().toLowerCase();
  if (l === "java") return "java";
  if (l === "ts" || l === "typescript") return "typescript";
  if (l === "js" || l === "javascript") return "javascript";
  if (l === "sql") return "sql";
  return "text";
}

export function tokenizeCodeSync(code: string, lang: string): ThemedToken[][] {
  const normalized = normalizeLanguage(lang);
  if (normalized === "text" || !cachedHighlighter) {
    return code.split("\n").map((line) => [
      {
        content: line,
        offset: 0,
        color: undefined,
      } as ThemedToken,
    ]);
  }
  return cachedHighlighter.codeToTokensBase(code, {
    lang: normalized,
    theme: "obsidian-terminal" as Parameters<Highlighter["codeToTokensBase"]>[1]["theme"],
  });
}

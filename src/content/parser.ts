import type {
  CostTier,
  DeckData,
  InlineSegment,
  ModuleData,
  SlideBlock,
  SlideData,
  SlideTag,
} from "./types";

const COST_REGEX = /\bO\([^)\n]+\)/g;

export function classifyCost(token: string): CostTier {
  const inner = token.slice(2, -1).trim();
  if (!inner) return "neutral";

  if (inner === "1" || inner === "log n") {
    return "green";
  }
  if (
    inner === "2ⁿ" ||
    inner === "2^n" ||
    inner.includes("2ⁿ") ||
    inner.includes("n³") ||
    inner.includes("n × n log n")
  ) {
    return "red";
  }
  if (
    inner.includes("n²") ||
    inner.includes("N²") ||
    inner.includes("n × m") ||
    inner.includes("k²")
  ) {
    return "orange";
  }
  if (inner.includes("n log n")) {
    return "amber";
  }
  if (
    inner === "n" ||
    inner === "√n" ||
    inner.includes("n + m") ||
    inner.includes("n × L") ||
    inner.includes("m + n") ||
    inner === "length" ||
    inner === "size"
  ) {
    return "cyan";
  }
  return "neutral";
}

function unescapeMarkdown(text: string): string {
  return text
    .replace(/\\([\[\]<>_*`])/g, "$1")
    .replace(/\s*\(module\s+\d+\)/gi, "")
    .replace(/\s*That[’']s module\s+\d+\./gi, "");
}

function splitCostTokens(text: string): InlineSegment[] {
  const out: InlineSegment[] = [];
  let lastIndex = 0;
  COST_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = COST_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      out.push({ kind: "text", text: text.slice(lastIndex, match.index) });
    }
    const token = match[0];
    out.push({ kind: "cost", text: token, tier: classifyCost(token) });
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) {
    out.push({ kind: "text", text: text.slice(lastIndex) });
  }
  return out;
}

export function parseInline(raw: string): InlineSegment[] {
  const cleanedRaw = raw
    .replace(/\s*\(module\s+\d+\)/gi, "")
    .replace(/\s*That[’']s module\s+\d+\./gi, "");
  const segments: InlineSegment[] = [];
  const codeRe = /`([^`]+)`/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = codeRe.exec(cleanedRaw)) !== null) {
    if (match.index > lastIndex) {
      const plain = unescapeMarkdown(cleanedRaw.slice(lastIndex, match.index));
      segments.push(...splitCostTokens(plain));
    }
    const codeText = match[1];
    segments.push({
      kind: "code",
      text: codeText,
      isPrompt: codeText.trim() === "$ _",
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < cleanedRaw.length) {
    const plain = unescapeMarkdown(cleanedRaw.slice(lastIndex));
    segments.push(...splitCostTokens(plain));
  }

  return segments;
}

function isFootnoteParagraph(text: string): boolean {
  const t = text.trim();
  if (t.startsWith("Rough numbers") || t.startsWith("Rough size of the win")) {
    return true;
  }
  if (t.startsWith("Times assume ") || t.startsWith("Typical 64-bit")) {
    return true;
  }
  if (t.startsWith("Illustrative output")) {
    return true;
  }
  if (t.startsWith("(") && t.endsWith(")")) {
    return true;
  }
  return false;
}

function detectTitleSlide(title: string, blocks: SlideBlock[]): boolean {
  if (blocks.length === 0 || blocks.length > 3) return false;
  if (!blocks.every((b) => b.type === "paragraph")) return false;
  if (title.toLowerCase().startsWith("title")) {
    return true;
  }
  const first = blocks[0];
  if (first.type !== "paragraph") return false;
  const headingPart = first.raw.split(":")[0].trim();
  const letters = headingPart.replace(/[^A-Za-z]/g, "");
  if (letters.length < 3) return false;
  const upperCount = letters.replace(/[^A-Z]/g, "").length;
  return upperCount / letters.length >= 0.8;
}

function inferCodeTitle(lang: string, code: string): string {
  const l = lang.trim().toLowerCase();
  if (!l) {
    if (code.includes("EXPLAIN ANALYZE") || code.includes("SELECT ")) return "psql // sql";
    if (code.includes("select * from")) return "sql.log // trace";
    if (code.includes("main()") && code.includes("|---")) return "flamegraph // stack";
    if (code.includes("application.properties")) return "application.properties";
    if (code.includes("$ exit")) return "session // tty";
    if (code.includes("asprof") || code.includes("node --cpu-prof") || code.includes("java -jar")) {
      return "shell // profiler";
    }
    return "terminal // stdout";
  }
  if (l === "java") {
    const classMatch = code.match(/class\s+(\w+)/);
    if (classMatch) return `${classMatch[1]}.java`;
    return "Snippet.java";
  }
  if (l === "ts" || l === "typescript") return "snippet.ts";
  if (l === "js" || l === "javascript") return "check.js";
  if (l === "sql") return "query.sql";
  return `snippet.${l}`;
}

function parseTableRow(line: string): string[] {
  const trimmed = line.trim();
  const stripped = trimmed.replace(/^\|/, "").replace(/\|$/, "");
  return stripped.split("|").map((cell) => cell.trim());
}

function isSeparatorRow(cells: string[]): boolean {
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseSlideBlocks(bodyLines: string[]): SlideBlock[] {
  const blocks: SlideBlock[] = [];
  let i = 0;

  while (i < bodyLines.length) {
    const line = bodyLines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < bodyLines.length && !bodyLines[i].trim().startsWith("```")) {
        codeLines.push(bodyLines[i]);
        i++;
      }
      if (i < bodyLines.length && bodyLines[i].trim().startsWith("```")) {
        i++;
      }
      const code = codeLines.join("\n");
      blocks.push({
        type: "code",
        language: lang || "text",
        code,
        title: inferCodeTitle(lang, code),
        lines: codeLines,
      });
      continue;
    }

    if (trimmed.startsWith("|")) {
      const tableLines: string[] = [];
      while (i < bodyLines.length && bodyLines[i].trim().startsWith("|")) {
        tableLines.push(bodyLines[i].trim());
        i++;
      }
      if (tableLines.length >= 2) {
        const rawHeaders = parseTableRow(tableLines[0]).map(unescapeMarkdown);
        const maybeSep = parseTableRow(tableLines[1]);
        const bodyStart = isSeparatorRow(maybeSep) ? 2 : 1;
        const rows = tableLines.slice(bodyStart).map((rowLine) => {
          const rawCells = parseTableRow(rowLine);
          return {
            raw: rawCells.map(unescapeMarkdown),
            cells: rawCells.map((cell) => parseInline(cell)),
          };
        });
        blocks.push({
          type: "table",
          rawHeaders,
          headers: rawHeaders.map((h) => parseInline(h)),
          rows,
        });
        continue;
      }
    }

    const bulletMatch = line.match(/^\s*-\s+(.*)$/);
    const numMatch = line.match(/^\s*(\d+)\.\s+(.*)$/);
    if (bulletMatch || numMatch) {
      const ordered = Boolean(numMatch);
      const items: { raw: string; segments: InlineSegment[]; number?: number }[] = [];
      while (i < bodyLines.length) {
        const cur = bodyLines[i];
        const b = cur.match(/^\s*-\s+(.*)$/);
        const n = cur.match(/^\s*(\d+)\.\s+(.*)$/);
        if (ordered && n) {
          items.push({
            number: Number(n[1]),
            raw: unescapeMarkdown(n[2]),
            segments: parseInline(n[2]),
          });
          i++;
        } else if (!ordered && b) {
          items.push({
            raw: unescapeMarkdown(b[1]),
            segments: parseInline(b[1]),
          });
          i++;
        } else {
          break;
        }
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    const paraLines: string[] = [];
    while (i < bodyLines.length) {
      const cur = bodyLines[i];
      const curTrim = cur.trim();
      if (
        !curTrim ||
        curTrim.startsWith("```") ||
        curTrim.startsWith("|") ||
        /^\s*-\s+/.test(cur) ||
        /^\s*\d+\.\s+/.test(cur)
      ) {
        break;
      }
      paraLines.push(curTrim);
      i++;
    }
    const joined = paraLines.join(" ");
    const unescaped = unescapeMarkdown(joined);
    blocks.push({
      type: "paragraph",
      raw: unescaped,
      segments: parseInline(joined),
      isFootnote: isFootnoteParagraph(unescaped),
      isPromptOnly: joined === "`$ _`",
    });
  }

  return blocks;
}

function computeDefaultSteps(id: string, blocks: SlideBlock[]): number {
  // On 0.3 ("The map"), show all 10 topics immediately with 0 extra steps so 1 keypress moves into Module 1
  if (id === "0.3") return 0;
  let steps = 0;
  for (const block of blocks) {
    if (block.type === "list") {
      steps += block.items.length;
    } else if (block.type === "table") {
      steps += block.rows.length;
    }
  }
  return steps;
}

export function parseSlidesMarkdown(markdown: string): DeckData {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  let deckTitle = "Programming Complexities";
  const rawModules: ModuleData[] = [];
  const rawSlides: SlideData[] = [];

  let currentModule: ModuleData | null = null;
  let currentSlideMeta: { id: string; title: string; tag: SlideTag } | null = null;
  let currentBody: string[] = [];

  const flushSlide = () => {
    if (!currentSlideMeta || !currentModule) return;

    // Remove Opening slides 0.1 and 0.2; keep only 0.3 ("The map") from Module 0
    if (currentSlideMeta.id === "0.1" || currentSlideMeta.id === "0.2") {
      currentSlideMeta = null;
      currentBody = [];
      return;
    }

    const blocks = parseSlideBlocks(currentBody);
    const isTitleSlide = detectTitleSlide(currentSlideMeta.title, blocks);
    const lowerTitle = currentSlideMeta.title.toLowerCase();

    const cleanTitle =
      currentSlideMeta.title === "Title"
        ? currentModule.title
        : currentSlideMeta.title.replace(/^Title:\s*/i, "");

    const slide: SlideData = {
      id: currentSlideMeta.id,
      moduleId: currentModule.id,
      moduleTitle: currentSlideMeta.id === "0.3" ? "The map" : currentModule.title,
      title: cleanTitle,
      tag: currentSlideMeta.tag,
      isTitleSlide,
      isTakeaway: lowerTitle.includes("takeaway"),
      isDemo: lowerTitle.includes("demo"),
      blocks,
      stepCount: computeDefaultSteps(currentSlideMeta.id, blocks),
      rawText: currentBody.join("\n").trim(),
    };
    rawSlides.push(slide);
    currentModule.slideIds.push(slide.id);
    if (slide.tag === "DEEP") {
      currentModule.deepCount += 1;
    }
    currentSlideMeta = null;
    currentBody = [];
  };

  for (const line of lines) {
    const h1Match = line.match(/^#\s+(.+)$/);
    if (h1Match && rawSlides.length === 0 && rawModules.length === 0) {
      deckTitle = h1Match[1].split(":")[0].trim();
      continue;
    }

    const modMatch = line.match(/^##\s+Module\s+(\d+):\s+(.+)$/);
    if (modMatch) {
      flushSlide();
      currentModule = {
        id: Number(modMatch[1]),
        title: unescapeMarkdown(modMatch[2].trim()),
        slideIds: [],
        deepCount: 0,
      };
      rawModules.push(currentModule);
      continue;
    }

    const slideMatch = line.match(/^###\s+([0-9]+\.[0-9]+)\s+·\s+(.+?)\s+·\s+(CORE|DEEP)\s*$/);
    if (slideMatch) {
      flushSlide();
      currentSlideMeta = {
        id: slideMatch[1].trim(),
        title: unescapeMarkdown(slideMatch[2].trim()),
        tag: slideMatch[3] as SlideTag,
      };
      continue;
    }

    if (currentSlideMeta) {
      currentBody.push(line);
    }
  }

  flushSlide();

  // Order pages: start with Module 1..10, or place "The map" (0.3) right at the beginning?
  // Let's double check: "lets start the pages with module 1. remove all module numbers from the pages. remove opening and keep only map from module 0."
  // Putting "The map" (0.3) as the opening roadmap page followed immediately by Module 1 (1.1..1.5), and removing "Opening" from modules (renaming 0.3's section to "The map")!
  // Wait — what if the user literally wants 1.1 first OR 0.3 ("The map") first?
  // Look: if you keep ONLY "The map" from Module 0 ("remove opening and keep only map from module 0"), "The map" IS the remaining slide of Module 0 right before Module 1!
  // Start pages with Module 1 (1.1); keep "The map" (0.3) accessible in Topics menu
  const mapSlides = rawSlides.filter((s) => s.id === "0.3");
  const mainSlides = rawSlides.filter((s) => s.id !== "0.3");
  const orderedSlides = [...mainSlides, ...mapSlides];

  const modules = rawModules
    .filter((m) => m.slideIds.length > 0)
    .map((m) => (m.id === 0 ? { ...m, title: "The map" } : m));

  return {
    title: deckTitle,
    modules,
    slides: orderedSlides,
  };
}

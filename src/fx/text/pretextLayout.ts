import {
  prepare,
  prepareWithSegments,
  measureLineStats,
  layout,
  layoutWithLines,
  type PreparedText,
  type PreparedTextWithSegments,
  type LayoutLine,
} from "@chenglou/pretext";
import {
  prepareRichInline,
  measureRichInlineStats,
  type PreparedRichInline,
  type RichInlineItem,
} from "@chenglou/pretext/rich-inline";
import type { InlineSegment, SlideData } from "../../content/types";

const preparedCache = new Map<string, PreparedText>();
const preparedSegmentsCache = new Map<string, PreparedTextWithSegments>();
const preparedRichCache = new Map<string, PreparedRichInline>();

function getPrepared(text: string, font: string, letterSpacing = 0): PreparedText {
  const key = `${font}|${letterSpacing.toFixed(2)}|${text}`;
  const cached = preparedCache.get(key);
  if (cached) return cached;
  const p = prepare(text, font, letterSpacing ? { letterSpacing } : undefined);
  preparedCache.set(key, p);
  return p;
}

export function getPreparedWithSegments(
  text: string,
  font: string,
  letterSpacing = 0
): PreparedTextWithSegments {
  const key = `${font}|${letterSpacing.toFixed(2)}|${text}`;
  const cached = preparedSegmentsCache.get(key);
  if (cached) return cached;
  const p = prepareWithSegments(
    text,
    font,
    letterSpacing ? { letterSpacing } : undefined
  );
  preparedSegmentsCache.set(key, p);
  return p;
}

function getPreparedRichSegments(
  segments: InlineSegment[],
  bodyPx: number,
  rawKey: string
): PreparedRichInline {
  const key = `${bodyPx}|${rawKey}`;
  const cached = preparedRichCache.get(key);
  if (cached) return cached;

  const baseFont = `400 ${bodyPx}px "JetBrains Mono"`;
  const pillPx = Math.max(12, Math.round(bodyPx * 0.9));
  const codeFont = `400 ${pillPx}px "JetBrains Mono"`;
  const costFont = `700 ${pillPx}px "JetBrains Mono"`;

  const items: RichInlineItem[] = segments.map((seg) => {
    if (seg.kind === "cost") {
      return {
        text: seg.text,
        font: costFont,
        break: "never",
        extraWidth: 22, // 1px border + 8px horizontal padding + 2px margin on each side
      };
    }
    if (seg.kind === "code") {
      return {
        text: seg.isPrompt ? "$ █" : seg.text,
        font: codeFont,
        break: "never",
        extraWidth: 18, // 1px border + 8px horizontal padding on each side
      };
    }
    return {
      text: seg.text,
      font: baseFont,
    };
  });

  const p = prepareRichInline(items);
  preparedRichCache.set(key, p);
  return p;
}

/**
 * O(log W) binary search using Pretext's zero-DOM measureLineStats to find the
 * narrowest balanced maxWidth that preserves the exact same line count — preventing
 * dangling single-word orphans and uneven ragged wraps on multi-line slide headlines
 * and paragraphs.
 */
export function balanceTextWidth(
  text: string,
  font: string,
  availableWidth: number,
  letterSpacing = 0
): number | undefined {
  if (!text || availableWidth <= 160) return undefined;
  const prepared = getPrepared(text, font, letterSpacing);
  const full = measureLineStats(prepared, availableWidth);
  if (full.lineCount <= 1) return undefined;

  let lo = Math.max(140, availableWidth / full.lineCount);
  let hi = availableWidth;
  for (let iter = 0; iter < 9; iter++) {
    const mid = (lo + hi) * 0.5;
    const stats = measureLineStats(prepared, mid);
    if (stats.lineCount <= full.lineCount) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  const balanced = measureLineStats(prepared, hi);
  // Add a 4px subpixel safety margin so browser glyph hinting never adds an extra wrap
  return Math.min(availableWidth, Math.ceil(balanced.maxLineWidth) + 4);
}

/**
 * Same O(log W) balanced line-width calculation for paragraphs/items containing
 * mixed inline code pills (`inline-code`) and Big-O badges (`cost-badge`) via
 * `@chenglou/pretext/rich-inline`.
 */
export function balanceRichSegmentsWidth(
  segments: InlineSegment[],
  rawKey: string,
  bodyPx: number,
  availableWidth: number
): number | undefined {
  if (segments.length === 0 || availableWidth <= 180) return undefined;
  const prepared = getPreparedRichSegments(segments, bodyPx, rawKey);
  const full = measureRichInlineStats(prepared, availableWidth);
  if (full.lineCount <= 1) return undefined;

  let lo = Math.max(160, availableWidth / full.lineCount);
  let hi = availableWidth;
  for (let iter = 0; iter < 9; iter++) {
    const mid = (lo + hi) * 0.5;
    const stats = measureRichInlineStats(prepared, mid);
    if (stats.lineCount <= full.lineCount) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  const balanced = measureRichInlineStats(prepared, hi);
  return Math.min(availableWidth, Math.ceil(balanced.maxLineWidth) + 6);
}

export interface SlidePretextFit {
  compact: boolean;
  forceSingleCol: boolean;
  contentColWidth: number;
  h1FontPx: number;
  h2FontPx: number;
  bodyFontPx: number;
  balancedTitleMaxWidth?: number;
  balancedSubMaxWidth?: number;
}

/**
 * Measures real wrapped height & line counts of a slide's headline, rich-inline list items,
 * paragraphs, tables, and code blocks at the live viewport size using `@chenglou/pretext`
 * (zero DOM queries / zero layout thrashing) to choose typography density, column split,
 * and orphan-free balanced headline widths.
 */
export function measureSlideContentFit(
  slide: SlideData,
  hasVisual: boolean,
  viewportW: number,
  viewportH: number
): SlidePretextFit {
  const gutterX = Math.min(96, Math.max(24, viewportW * 0.055));
  const padY = Math.min(56, Math.max(28, viewportH * 0.045));
  const innerW = Math.max(320, Math.min(1680, viewportW - gutterX * 2));
  const availH = Math.max(360, viewportH - padY * 2);

  const h1FontPx = Math.round(Math.min(84, Math.max(40, viewportW * 0.052)));
  const h2FontPx = Math.round(Math.min(46, Math.max(26, viewportW * 0.0275)));
  const normalBodyPx = Math.round(Math.min(24, Math.max(17, viewportW * 0.0145)));
  const compactBodyPx = Math.round(Math.min(20, Math.max(15, viewportW * 0.012)));

  if (slide.isTitleSlide) {
    const first = slide.blocks[0];
    const second = slide.blocks[1];
    const titleText = first?.type === "paragraph" ? first.raw : slide.title;
    const subText =
      second?.type === "paragraph" && !second.isPromptOnly ? second.raw : "";
    const heroMaxW = Math.min(920, innerW);
    const subMaxW = Math.min(heroMaxW, normalBodyPx * 33);

    return {
      compact: false,
      forceSingleCol: true,
      contentColWidth: heroMaxW,
      h1FontPx,
      h2FontPx,
      bodyFontPx: normalBodyPx,
      balancedTitleMaxWidth: balanceTextWidth(
        titleText,
        `700 ${h1FontPx}px "JetBrains Mono"`,
        heroMaxW,
        -0.035 * h1FontPx
      ),
      balancedSubMaxWidth: subText
        ? balanceTextWidth(
            subText,
            `400 ${normalBodyPx}px "JetBrains Mono"`,
            subMaxW
          )
        : undefined,
    };
  }

  const hasWideStructuralBlock =
    slide.blocks.some((b) => b.type === "table" && b.rawHeaders.length >= 4) ||
    slide.blocks.some((b) => b.type === "code" && b.lines.length >= 17);

  const twoColSupported = viewportW > 1100 && hasVisual && !hasWideStructuralBlock;
  const colGap = Math.min(56, Math.max(24, viewportW * 0.035));
  const twoColContentW = twoColSupported
    ? Math.floor((innerW - colGap) * (1.15 / 2.05))
    : innerW;

  const estimateHeight = (colW: number, isCompact: boolean): { height: number; maxItemLines: number } => {
    const bodyPx = isCompact ? compactBodyPx : normalBodyPx;
    const lineH = Math.round(bodyPx * (isCompact ? 1.5 : 1.56));
    const h2Prep = getPrepared(
      slide.title,
      `700 ${h2FontPx}px "JetBrains Mono"`,
      -0.025 * h2FontPx
    );
    const h2Layout = layout(h2Prep, innerW, Math.round(h2FontPx * 1.14));

    let totalH = 26 + h2Layout.height + (isCompact ? 30 : 42);
    let maxItemLines = 1;

    for (let bIdx = 0; bIdx < slide.blocks.length; bIdx++) {
      const b = slide.blocks[bIdx];
      if (b.type === "paragraph") {
        const pPrep = getPreparedRichSegments(
          b.segments,
          b.isFootnote ? 14 : bodyPx,
          `${slide.id}:p:${bIdx}:${b.raw}`
        );
        const stats = measureRichInlineStats(pPrep, Math.min(colW, bodyPx * 42));
        totalH += stats.lineCount * lineH + 12;
        maxItemLines = Math.max(maxItemLines, stats.lineCount);
      } else if (b.type === "list") {
        const itemTextW = Math.max(180, colW - 78); // padding (32) + index (32) + gap (14)
        for (let i = 0; i < b.items.length; i++) {
          const item = b.items[i];
          const iPrep = getPreparedRichSegments(
            item.segments,
            bodyPx,
            `${slide.id}:li:${bIdx}:${i}:${item.raw}`
          );
          const stats = measureRichInlineStats(iPrep, itemTextW);
          totalH += stats.lineCount * lineH + 18 + 6;
          maxItemLines = Math.max(maxItemLines, stats.lineCount);
        }
        totalH += 8;
      } else if (b.type === "table") {
        const cols = Math.max(1, b.rawHeaders.length);
        const cellW = Math.max(90, Math.floor((colW - 36 * cols) / cols));
        const tblPx = Math.round(
          isCompact
            ? Math.min(16, Math.max(13, viewportW * 0.01))
            : Math.min(19, Math.max(14, viewportW * 0.0115))
        );
        const tblLineH = Math.round(tblPx * 1.45);
        totalH += 34 + 40; // table bar + header row
        for (let r = 0; r < b.rows.length; r++) {
          let rowLines = 1;
          for (let c = 0; c < b.rows[r].cells.length; c++) {
            const cPrep = getPreparedRichSegments(
              b.rows[r].cells[c],
              tblPx,
              `${slide.id}:td:${bIdx}:${r}:${c}:${b.rows[r].raw[c] ?? ""}`
            );
            const stats = measureRichInlineStats(cPrep, cellW);
            rowLines = Math.max(rowLines, stats.lineCount);
          }
          totalH += rowLines * tblLineH + 23;
          maxItemLines = Math.max(maxItemLines, rowLines);
        }
        totalH += 16;
      } else if (b.type === "code") {
        const codePx = Math.round(
          isCompact
            ? Math.min(15, Math.max(12, viewportW * 0.0092))
            : Math.min(17, Math.max(13, viewportW * 0.0105))
        );
        const codeLineH = Math.round(codePx * (isCompact ? 1.44 : 1.52));
        totalH += 34 + (isCompact ? 20 : 28) + b.lines.length * codeLineH + 10;
      }
    }

    return { height: totalH, maxItemLines };
  };

  const normalFit = estimateHeight(twoColContentW, false);
  // Switch to compact if Pretext measures overflow in normal density or long code block
  const compact =
    normalFit.height > availH * 0.94 ||
    slide.blocks.some((b) => b.type === "code" && b.lines.length > 13);

  const chosenTwoColFit = compact ? estimateHeight(twoColContentW, true) : normalFit;
  // If 2-column wrapping severely squeezes table cells or bullets (>= 4 wrapped lines) while 1-col relieves it, stack cleanly
  const forceSingleCol =
    !twoColSupported ||
    (hasVisual &&
      slide.blocks.some((b) => b.type === "table") &&
      chosenTwoColFit.maxItemLines >= 3);

  const finalColW = forceSingleCol ? innerW : twoColContentW;
  const finalBodyPx = compact ? compactBodyPx : normalBodyPx;

  return {
    compact,
    forceSingleCol,
    contentColWidth: finalColW,
    h1FontPx,
    h2FontPx,
    bodyFontPx: finalBodyPx,
    balancedTitleMaxWidth: balanceTextWidth(
      slide.title,
      `700 ${h2FontPx}px "JetBrains Mono"`,
      innerW,
      -0.025 * h2FontPx
    ),
  };
}

/**
 * Multi-line overflow-safe `<canvas>` caption layout powered by `@chenglou/pretext`.
 * Replaces raw `ctx.fillText` in diagrams so callouts wrap cleanly within `maxWidth`
 * and never clip off the right edge of visual panels.
 */
export function layoutCanvasCaption(
  text: string,
  font: string,
  maxWidth: number,
  lineHeight: number
): LayoutLine[] {
  const prepared = getPreparedWithSegments(text, font);
  return layoutWithLines(prepared, Math.max(80, maxWidth), lineHeight).lines;
}

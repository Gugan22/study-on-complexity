export type SlideTag = "CORE" | "DEEP";

export type InlineSegment =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string; isPrompt?: boolean }
  | { kind: "cost"; text: string; tier: CostTier };

export type CostTier =
  | "green"     // O(1), O(log n)
  | "cyan"      // O(n), O(√n), O(n + m)
  | "amber"     // O(n log n)
  | "orange"    // O(n²), O(n × m), O(n² × L)
  | "red"       // O(2ⁿ), O(n³), worse
  | "neutral";  // O( )

export type SlideBlock =
  | {
      type: "paragraph";
      raw: string;
      segments: InlineSegment[];
      isFootnote: boolean;
      isPromptOnly: boolean;
    }
  | {
      type: "list";
      ordered: boolean;
      items: { raw: string; segments: InlineSegment[]; number?: number }[];
    }
  | {
      type: "table";
      headers: InlineSegment[][];
      rawHeaders: string[];
      rows: { raw: string[]; cells: InlineSegment[][] }[];
    }
  | {
      type: "code";
      language: string;
      code: string;
      title: string;
      lines: string[];
    };

export interface SlideData {
  id: string;
  moduleId: number;
  moduleTitle: string;
  title: string;
  tag: SlideTag;
  isTitleSlide: boolean;
  isTakeaway: boolean;
  isDemo: boolean;
  blocks: SlideBlock[];
  stepCount: number;
  rawText: string;
}

export interface ModuleData {
  id: number;
  title: string;
  slideIds: string[];
  deepCount: number;
}

export interface DeckData {
  title: string;
  modules: ModuleData[];
  slides: SlideData[];
}

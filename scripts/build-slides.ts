import fs from "node:fs";
import path from "node:path";
import { parseSlidesMarkdown } from "../src/content/parser.ts";

const root = process.cwd();
const mdPath = path.join(root, "content", "slides.md");
const outDir = path.join(root, "src", "data");
const outPath = path.join(outDir, "slides.json");

const markdown = fs.readFileSync(mdPath, "utf8");
const deck = parseSlidesMarkdown(markdown);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(deck, null, 2), "utf8");

console.log(
  `Generated slides.json: ${deck.modules.length} modules, ${deck.slides.length} slides`
);

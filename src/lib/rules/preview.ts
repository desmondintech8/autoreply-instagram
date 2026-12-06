import { matchComment } from "./matcher";
import type { MatchableRule, MatchMode } from "./types";

// See planning/01-prd.md#8 (F-004.9) and planning/decisions.md#D-040

export type PreviewSample = { text: string; matched: boolean };

const MAX_PREVIEW_KEYWORDS = 5;
const REGEX_META = /[\\^$.|?*+()[\]{}]/;

export const MODE_HINT: Record<MatchMode, string> = {
  contains: "contains: any comment with the keyword inside it, in any case",
  whole_word:
    "whole word: the keyword on its own, so balloons or balloonist will not match",
  exact: "exact: the comment must be only the keyword, nothing else",
  regex: "regex: any comment the pattern finds, ignoring case",
};

function titleCase(text: string): string {
  return text.replace(/\p{L}[\p{L}\p{N}]*/gu, (word) => {
    const [first = "", ...rest] = Array.from(word);
    return first.toUpperCase() + rest.join("").toLowerCase();
  });
}

function dropOneLetter(text: string): string | null {
  const chars = Array.from(text);
  if (chars.length < 4) return null;
  chars.splice(Math.floor(chars.length / 2), 1);
  return chars.join("");
}

function variantsOf(keyword: string): string[] {
  const out = [
    keyword,
    keyword.toUpperCase(),
    titleCase(keyword),
    `${keyword}!!`,
    `i want the ${keyword} pls`,
    `${keyword} 🎈`,
    `${keyword}🎈`,
    `  ${keyword.split(" ").join("   ")}  `,
    `${keyword}s`,
    `${keyword}ist`,
  ];
  const typo = dropOneLetter(keyword);
  if (typo) out.push(typo);
  return out;
}

function literalsFromPattern(pattern: string): string[] {
  const branches = pattern
    .replace(/\\b/g, "")
    .replace(/^\^|\$$/g, "")
    .replace(/[()]/g, "")
    .replace(/\(\?i\)/g, "")
    .split("|");
  const out: string[] = [];
  for (const raw of branches) {
    const branch = raw.trim();
    if (branch !== "" && !REGEX_META.test(branch)) out.push(branch);
  }
  return out;
}

export const MAX_PREVIEW_PER_LIST = 8;

export function buildPreview(
  rule: MatchableRule,
  extraTexts: readonly string[] = [],
): PreviewSample[] {
  const seen = new Set<string>();
  const samples: PreviewSample[] = [];
  const add = (text: string) => {
    if (text.trim() === "" || seen.has(text)) return;
    seen.add(text);
    samples.push({
      text,
      matched: matchComment(rule, text).matched,
    });
  };

  const keywords = rule.keywords
    .filter((keyword) => keyword.trim() !== "")
    .slice(0, MAX_PREVIEW_KEYWORDS);

  const groups: string[][] = keywords.map((keyword) =>
    rule.matchMode === "regex"
      ? literalsFromPattern(keyword).flatMap(variantsOf)
      : variantsOf(keyword.trim()),
  );
  const longest = Math.max(0, ...groups.map((group) => group.length));
  for (let i = 0; i < longest; i++) {
    for (const group of groups) {
      const text = group[i];
      if (text !== undefined) add(text);
    }
  }
  for (const text of extraTexts) add(text);
  return samples;
}

export function splitPreview(
  samples: readonly PreviewSample[],
  max: number = MAX_PREVIEW_PER_LIST,
): { willMatch: string[]; wontMatch: string[] } {
  return {
    willMatch: samples
      .filter((s) => s.matched)
      .map((s) => s.text)
      .slice(0, max),
    wontMatch: samples
      .filter((s) => !s.matched)
      .map((s) => s.text)
      .slice(0, max),
  };
}

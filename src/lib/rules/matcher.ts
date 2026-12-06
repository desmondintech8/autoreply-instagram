import { RE2JS } from "re2js";
import { normalize } from "./normalize";
import type { MatchableRule, MatchResult } from "./types";

const WORD_CHAR = /[\p{L}\p{N}_]/u;

function containsWholeWord(text: string, keyword: string): boolean {
  let from = 0;
  while (from <= text.length - keyword.length) {
    const at = text.indexOf(keyword, from);
    if (at === -1) return false;
    const before = at === 0 ? "" : (text[at - 1] ?? "");
    const after = text[at + keyword.length] ?? "";
    if (!WORD_CHAR.test(before) && !WORD_CHAR.test(after)) return true;
    from = at + 1;
  }
  return false;
}

function matchesRegex(pattern: string, text: string): boolean {
  try {
    return RE2JS.compile(pattern, RE2JS.CASE_INSENSITIVE).matcher(text).find();
  } catch {
    return false;
  }
}

export function matchComment(
  rule: MatchableRule,
  commentText: string,
): MatchResult {
  const text = normalize(commentText);
  if (text === "") return { matched: false };

  for (const keyword of rule.keywords) {
    if (rule.matchMode === "regex") {
      if (keyword !== "" && matchesRegex(keyword, text))
        return { matched: true, keyword };
      continue;
    }
    const needle = normalize(keyword);
    if (needle === "") continue;
    const hit =
      rule.matchMode === "exact"
        ? text === needle
        : rule.matchMode === "whole_word"
          ? containsWholeWord(text, needle)
          : text.includes(needle);
    if (hit) return { matched: true, keyword };
  }
  return { matched: false };
}

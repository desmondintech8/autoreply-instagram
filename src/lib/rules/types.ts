export const MATCH_MODES = [
  "contains",
  "whole_word",
  "exact",
  "regex",
] as const;

export type MatchMode = (typeof MATCH_MODES)[number];

export const MAX_KEYWORDS = 20;
export const MAX_REGEX_LENGTH = 200;
export const MAX_REPLY_VARIANTS = 10;

export type MatchableRule = {
  matchMode: MatchMode;
  keywords: readonly string[];
};

export type MatchResult = {
  matched: boolean;
  keyword?: string;
};

export type RuleFieldErrors = Record<string, string>;

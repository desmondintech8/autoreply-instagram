const EMOJI = "\\p{Extended_Pictographic}\\uFE0F\\u200D\\u{1F3FB}-\\u{1F3FF}";
const SPACE_BEFORE_EMOJI = new RegExp(`\\s+(?=[${EMOJI}])`, "gu");
const SPACE_AFTER_EMOJI = new RegExp(`(?<=[${EMOJI}])\\s+`, "gu");

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/gu, " ")
    .trim()
    .replace(SPACE_BEFORE_EMOJI, "")
    .replace(SPACE_AFTER_EMOJI, "");
}

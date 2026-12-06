import { RE2JS } from "re2js";
import { z } from "zod";
import {
  MATCH_MODES,
  MAX_KEYWORDS,
  MAX_REGEX_LENGTH,
  MAX_REPLY_VARIANTS,
  type RuleFieldErrors,
} from "./types";

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function regexError(pattern: string): string | null {
  if (pattern.length > MAX_REGEX_LENGTH) {
    return `Regex must be at most ${MAX_REGEX_LENGTH} characters`;
  }
  try {
    RE2JS.compile(pattern, RE2JS.CASE_INSENSITIVE);
    return null;
  } catch (error) {
    return error instanceof Error
      ? `Invalid regex: ${error.message}`
      : "Invalid regex";
  }
}

export const ruleInputSchema = z
  .object({
    matchMode: z.enum(MATCH_MODES),
    keywords: z
      .array(z.string().trim().min(1, "Keyword cannot be empty"))
      .min(1, "Add at least 1 keyword")
      .max(MAX_KEYWORDS, `At most ${MAX_KEYWORDS} keywords`),
    dmText: z.string().trim().min(1, "DM text is required"),
    resourceUrl: z
      .string()
      .trim()
      .min(1, "Resource URL is required")
      .refine(isHttpUrl, "URL must start with http:// or https://"),
    buttonLabel: z
      .string()
      .trim()
      .min(1, "Button label is required")
      .max(20, "Button label must be at most 20 characters"),
    followRequired: z.boolean().default(false),
    gateText: z.string().trim().default(""),
    publicReplyEnabled: z.boolean().default(false),
    publicReplyVariants: z
      .array(z.string().trim().min(1, "Variant cannot be empty"))
      .default([]),
    active: z.boolean().default(true),
  })
  .superRefine((rule, ctx) => {
    if (rule.matchMode === "regex") {
      rule.keywords.forEach((pattern, index) => {
        const message = regexError(pattern);
        if (message)
          ctx.addIssue({ code: "custom", path: ["keywords", index], message });
      });
    }
    if (rule.publicReplyEnabled) {
      const count = rule.publicReplyVariants.length;
      if (count < 1 || count > MAX_REPLY_VARIANTS) {
        ctx.addIssue({
          code: "custom",
          path: ["publicReplyVariants"],
          message: `Provide 1 to ${MAX_REPLY_VARIANTS} reply variants`,
        });
      }
    }
  });

export type RuleInput = z.input<typeof ruleInputSchema>;
export type ValidRule = z.output<typeof ruleInputSchema>;

export type ValidateRuleResult =
  | { ok: true; value: ValidRule }
  | { ok: false; errors: RuleFieldErrors };

export function validateRule(input: unknown): ValidateRuleResult {
  const parsed = ruleInputSchema.safeParse(input);
  if (parsed.success) return { ok: true, value: parsed.data };
  const errors: RuleFieldErrors = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path.join(".") || "form";
    if (!(key in errors)) errors[key] = issue.message;
  }
  return { ok: false, errors };
}

import type { MatchMode } from "@/lib/rules/types";

// See planning/02-design.md#64-microcopy (CP-50 to CP-53, CP-60 to CP-64)

export const DEFAULT_DM_TEXT = "here you go! tap below to grab it 👇";
export const DEFAULT_BUTTON_LABEL = "get it";
export const DEFAULT_GATE_TEXT =
  "almost there! follow me first, then tap the button below and i'll send it right over";
export const NOT_FOLLOWING_TEXT =
  "hmm, not seeing a follow yet. follow me, then tap the button again 👇";
export const FOLLOW_BUTTON_TEXT = "I followed ✅";
export const DEFAULT_REPLY_VARIANTS = [
  "sent! check your DMs 📩",
  "just slid into your DMs 👀",
  "check your inbox, it's waiting for you ✨",
  "done! peek at your DMs",
  "on its way to your DMs 🚀",
];

export const MAX_MESSAGE_LENGTH = 640;

export type RuleFormValues = {
  matchMode: MatchMode;
  keywords: string[];
  dmText: string;
  resourceUrl: string;
  buttonLabel: string;
  followRequired: boolean;
  gateText: string;
  publicReplyEnabled: boolean;
  publicReplyVariants: string[];
  active: boolean;
};

export function emptyRuleValues(): RuleFormValues {
  return {
    matchMode: "contains",
    keywords: [],
    dmText: DEFAULT_DM_TEXT,
    resourceUrl: "",
    buttonLabel: DEFAULT_BUTTON_LABEL,
    followRequired: false,
    gateText: DEFAULT_GATE_TEXT,
    publicReplyEnabled: false,
    publicReplyVariants: [...DEFAULT_REPLY_VARIANTS],
    active: true,
  };
}

export function limitErrors(values: RuleFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  if (values.dmText.length > MAX_MESSAGE_LENGTH) {
    errors.dmText = `${values.dmText.length - MAX_MESSAGE_LENGTH} over`;
  }
  if (values.followRequired) {
    if (values.gateText.trim() === "") errors.gateText = "this one's required";
    else if (values.gateText.length > MAX_MESSAGE_LENGTH) {
      errors.gateText = `${values.gateText.length - MAX_MESSAGE_LENGTH} over`;
    }
  }
  return errors;
}

export function toRuleInput(values: RuleFormValues) {
  return {
    ...values,
    publicReplyVariants: values.publicReplyVariants.filter(
      (variant) => variant.trim() !== "",
    ),
  };
}

export const BOT_USER_AGENT_PATTERN =
  /facebookexternalhit|facebot|meta-externalagent/i;

export function isLinkPreviewBot(userAgent: string | null | undefined) {
  return !!userAgent && BOT_USER_AGENT_PATTERN.test(userAgent);
}

// See planning/02-design.md#2-colour-tokens, #8-motion, #42-radius

export const brand = {
  "color-black": "#131313",
  "color-amber": "#FFBD59",
  "color-navy": "#323B60",
  "color-slate": "#6A7F87",
  "color-mint": "#F3F9F9",
} as const;

export const colors = {
  bg: "#F3F9F9",
  surface: "#FFFFFF",
  "surface-raised": "#FFFFFF",
  "surface-muted": "#E6EFF0",
  "surface-highlight": "#FFF4DE",
  border: "#D3E0E2",
  "border-strong": "#6A7F87",
  text: "#323B60",
  "text-muted": "#56686F",
  "text-on-navy": "#F3F9F9",
  "text-on-navy-muted": "#C9D6D8",
  primary: "#FFBD59",
  "primary-foreground": "#323B60",
  "primary-hover": "#F5AC3D",
  "primary-active": "#EBA02F",
  secondary: "#323B60",
  "secondary-foreground": "#FFBD59",
  "secondary-hover": "#283050",
  "secondary-active": "#1F2640",
  "nav-hover": "#3C4672",
  nav: "#323B60",
  ring: "#323B60",
  "ring-halo": "#FFBD59",
  "ring-on-navy": "#FFBD59",
  success: "#1D6B47",
  "success-tint": "#E3F3EA",
  warning: "#8A5300",
  "warning-tint": "#FFF1D6",
  danger: "#B3261E",
  "danger-tint": "#FCE8E6",
  "danger-hover": "#962018",
  "danger-foreground": "#FFFFFF",
  info: "#2B5C8A",
  "info-tint": "#E3EEF8",
  neutral: "#4E6068",
  "neutral-tint": "#E6EEF0",
  scrim: "rgb(50 59 96 / 0.45)",
  "scrim-drawer": "rgb(243 249 249 / 0.4)",
  highlight: "#FFBD59",
} as const;

export const motion = {
  "duration-fast": "120ms",
  "duration-base": "200ms",
  "duration-slow": "280ms",
  "motion-ease-standard": "cubic-bezier(0.2, 0, 0, 1)",
  "motion-ease-exit": "cubic-bezier(0.4, 0, 1, 1)",
} as const;

export const radius = {
  "r-sm": "4px",
  "r-md": "6px",
  "r-lg": "12px",
  "r-pill": "9999px",
} as const;

export const elevation = {
  "elevation-float": "0 4px 16px rgb(50 59 96 / 0.08)",
} as const;

export const pwa = {
  themeColor: colors.nav,
  backgroundColor: colors.bg,
} as const;

export function themeCss(): string {
  const entries: Array<[string, string]> = [
    ...Object.entries(brand),
    ...Object.entries(colors),
    ...Object.entries(motion),
    ...Object.entries(radius),
    ...Object.entries(elevation),
  ];
  const body = entries.map(([name, value]) => `--${name}:${value};`).join("");
  return `:root{${body}}`;
}

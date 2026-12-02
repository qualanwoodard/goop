// Shared by the interactive Wings component and the standalone SVG exporter.
export const WING_PATH =
  "M248 184 C260 166 252 145 233 141 C215 138 202 126 192 113 C195 93 181 80 167 83 C151 85 144 101 151 115 C132 108 115 120 116 136 C116 146 122 152 130 157 C111 158 105 174 113 187 C118 196 129 201 140 198 C134 214 147 228 162 228 C173 228 182 222 187 214 C196 224 212 219 217 206 C230 212 243 201 248 184 Z";

export const WING_COLORS = [
  { offset: "0%", color: "#ffffff" },
  { offset: "55%", color: "#d6eaff" },
  { offset: "100%", color: "#c4def5" },
] as const;

// Lighting parameters shared by the live wings and standalone SVG exports.
export const GLASS_MATERIAL = {
  opacity: 0.62,
  edgeBlur: 2.5,
  depth: 5,
  shine: 0.85,
  sharpness: 30,
  shadow: "#6f91b6",
} as const;

export const WING_EDGE_COLORS = [
  { offset: "0%", color: "#ffffff", opacity: 0.95 },
  { offset: "38%", color: "#ffffff", opacity: 0.55 },
  { offset: "62%", color: "#7496bd", opacity: 0.25 },
  { offset: "100%", color: "#ffffff", opacity: 0.9 },
] as const;
export const WING_REST_TRANSFORM = "translate(0 3) rotate(0 248 184)";

// Dark glass keeps the body translucent and the rim softly lit.
export const DARK_WING_COLORS = [
  { offset: "0%", color: "#34435a" },
  { offset: "55%", color: "#192539" },
  { offset: "100%", color: "#101a2a" },
] as const;
export const DARK_GLASS_MATERIAL = {
  ...GLASS_MATERIAL,
  opacity: 0.58,
  shine: 0.32,
  shadow: "#101726",
} as const;
export const DARK_WING_EDGE_COLORS = [
  { offset: "0%", color: "#d7e5fa", opacity: 0.38 },
  { offset: "38%", color: "#b5c8e5", opacity: 0.18 },
  { offset: "62%", color: "#526b8d", opacity: 0.16 },
  { offset: "100%", color: "#9fb6d8", opacity: 0.28 },
] as const;

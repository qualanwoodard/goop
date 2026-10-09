// Shared by the interactive Wings component and the standalone SVG exporter.
export const WING_PATH = "M248 184 C260 166 252 145 233 141 C215 138 202 126 192 113 C195 93 181 80 167 83 C151 85 144 101 151 115 C132 108 115 120 116 136 C116 146 122 152 130 157 C111 158 105 174 113 187 C118 196 129 201 140 198 C134 214 147 228 162 228 C173 228 182 222 187 214 C196 224 212 219 217 206 C230 212 243 201 248 184 Z";

export const WING_COLORS = [
    { offset: "0%", color: "#ffffff" },
    { offset: "55%", color: "#d6eaff" },
    { offset: "100%", color: "#9cbddd" },
] as const;

// Lighting parameters shared by the live wings and standalone SVG exports.
export const GLASS_MATERIAL = {
    opacity: 0.18,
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
export const WING_REST_TRANSFORM = "translate(0 3) rotate(-7 248 184)";

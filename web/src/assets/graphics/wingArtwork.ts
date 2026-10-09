// Shared by the interactive Wings component and the standalone SVG exporter.
export const WING_PATH = "M248 184 C260 166 252 145 233 141 C215 138 202 126 192 113 C195 93 181 80 167 83 C151 85 144 101 151 115 C132 108 115 120 116 136 C116 146 122 152 130 157 C111 158 105 174 113 187 C118 196 129 201 140 198 C134 214 147 228 162 228 C173 228 182 222 187 214 C196 224 212 219 217 206 C230 212 243 201 248 184 Z";

export const WING_COLORS = [
    { offset: "0%", color: "#ffffff" },
    { offset: "55%", color: "#c9e6ff" },
    { offset: "100%", color: "#87b8ed" },
] as const;

export const WING_GLOW = { halo: 18, bloom: 5 };
export const WING_REST_TRANSFORM = "translate(0 3) rotate(-7 248 184)";

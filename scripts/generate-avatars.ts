import fs from "node:fs";
import path from "node:path";
import { DEMO_USER_SEED, SEED_PROFILES, type SeedProfile } from "../src/db/seed-data";

function shadeHex(hex: string, amount: number): string {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function renderHairBack(p: SeedProfile): string {
  switch (p.hairStyle) {
    case "waves":
      return `<path d="M132 196 C128 112 272 112 268 196 C282 265 278 338 256 368 C236 335 164 335 144 368 C122 338 118 265 132 196 Z" fill="${p.hairColor}" stroke="#15121D" stroke-width="5" stroke-linejoin="round"/>`;
    case "curls":
      return `
        <g fill="${p.hairColor}" stroke="#15121D" stroke-width="5">
          <circle cx="136" cy="202" r="32"/>
          <circle cx="264" cy="202" r="32"/>
          <circle cx="128" cy="250" r="28"/>
          <circle cx="272" cy="250" r="28"/>
          <circle cx="142" cy="296" r="26"/>
          <circle cx="258" cy="296" r="26"/>
          <circle cx="164" cy="148" r="34"/>
          <circle cx="236" cy="148" r="34"/>
          <circle cx="200" cy="134" r="36"/>
        </g>`;
    case "bob":
      return `<path d="M130 198 C128 114 272 114 270 198 L274 282 C258 294 242 292 232 284 L168 284 C158 292 142 294 126 282 Z" fill="${p.hairColor}" stroke="#15121D" stroke-width="5" stroke-linejoin="round"/>`;
    case "bun":
      return `
        <circle cx="200" cy="108" r="36" fill="${p.hairColor}" stroke="#15121D" stroke-width="5"/>
        <path d="M138 196 C138 122 262 122 262 196 Z" fill="${p.hairColor}" stroke="#15121D" stroke-width="5"/>`;
    case "ponytail":
      return `
        <path d="M236 142 C292 134 310 218 282 308 C264 286 254 252 246 218 Z" fill="${p.hairColor}" stroke="#15121D" stroke-width="5" stroke-linejoin="round"/>
        <path d="M138 196 C138 122 262 122 262 196 Z" fill="${p.hairColor}" stroke="#15121D" stroke-width="5"/>`;
    default:
      return `<path d="M138 198 C136 122 264 122 262 198 Z" fill="${p.hairColor}" stroke="#15121D" stroke-width="5"/>`;
  }
}

function renderHairFront(p: SeedProfile): string {
  switch (p.hairStyle) {
    case "waves":
    case "bob":
      return `<path d="M138 194 C144 134 256 134 262 194 C242 168 214 164 200 178 C186 164 158 168 138 194 Z" fill="${p.hairColor}" stroke="#15121D" stroke-width="5" stroke-linejoin="round"/>`;
    case "curls":
      return `<path d="M138 194 C152 146 248 146 262 194 C244 176 226 178 214 186 C202 172 184 176 172 186 C158 176 146 184 138 194 Z" fill="${p.hairColor}" stroke="#15121D" stroke-width="5" stroke-linejoin="round"/>`;
    case "bun":
    case "ponytail":
      return `<path d="M138 196 C142 138 258 138 262 196 C238 172 212 170 200 182 C188 170 162 172 138 196 Z" fill="${p.hairColor}" stroke="#15121D" stroke-width="5" stroke-linejoin="round"/>`;
    case "fade":
      return `<path d="M142 190 C142 132 258 132 258 190 C236 164 164 164 142 190 Z" fill="${p.hairColor}" stroke="#15121D" stroke-width="5" stroke-linejoin="round"/>`;
    case "parted":
      return `<path d="M138 196 C140 128 260 128 262 196 C244 166 206 164 186 182 C166 168 150 176 138 196 Z" fill="${p.hairColor}" stroke="#15121D" stroke-width="5" stroke-linejoin="round"/>`;
    case "short":
    default:
      return `<path d="M140 194 C144 134 256 134 260 194 C236 170 164 170 140 194 Z" fill="${p.hairColor}" stroke="#15121D" stroke-width="5" stroke-linejoin="round"/>`;
  }
}

function renderPortraitSvg(p: SeedProfile, index: number): string {
  const shirtColors = ["#15121D", "#FF3D81", "#2B2440", "#0E8F48", "#D81E63", "#3A2E5C"];
  const shirt = shirtColors[index % shirtColors.length];
  const backdrop2 = shadeHex(p.backdrop, -14);
  const skinShadow = shadeHex(p.skinTone, -18);

  const glassesSvg = p.glasses
    ? `<g fill="none" stroke="#15121D" stroke-width="4.5">
         <rect x="155" y="206" width="36" height="26" rx="10" fill="#FFFFFF" fill-opacity="0.18"/>
         <rect x="209" y="206" width="36" height="26" rx="10" fill="#FFFFFF" fill-opacity="0.18"/>
         <path d="M191 218 L209 218"/>
       </g>`
    : "";

  const beardSvg = p.beard
    ? `<path d="M144 238 C146 286 174 306 200 306 C226 306 254 286 256 238 C246 256 226 266 200 266 C174 266 154 256 144 238 Z" fill="${p.hairColor}" opacity="0.88"/>`
    : "";

  const earringsSvg = p.earrings
    ? `<g fill="#FFE45C" stroke="#15121D" stroke-width="3.5">
         <circle cx="136" cy="242" r="7"/>
         <circle cx="264" cy="242" r="7"/>
       </g>`
    : "";

  const decoShapes =
    index % 3 === 0
      ? `<circle cx="72" cy="86" r="24" fill="${p.accent}" opacity="0.22"/>
         <circle cx="332" cy="112" r="14" fill="#FFFFFF" opacity="0.6"/>`
      : index % 3 === 1
      ? `<rect x="46" y="72" width="38" height="38" rx="12" transform="rotate(-12 65 91)" fill="#FFFFFF" opacity="0.5"/>
         <circle cx="336" cy="96" r="20" fill="${p.accent}" opacity="0.22"/>`
      : `<path d="M58 104 L82 68 L106 104 Z" fill="#FFFFFF" opacity="0.48"/>
         <circle cx="330" cy="84" r="18" fill="${p.accent}" opacity="0.2"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 480" width="400" height="480" role="img" aria-label="Illustrated portrait of ${p.name}">
  <defs>
    <linearGradient id="bg-${p.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p.backdrop}"/>
      <stop offset="100%" stop-color="${backdrop2}"/>
    </linearGradient>
  </defs>
  <rect width="400" height="480" fill="url(#bg-${p.id})"/>
  <circle cx="200" cy="240" r="164" fill="#FFFFFF" opacity="0.26"/>
  ${decoShapes}

  <!-- Hair back -->
  ${renderHairBack(p)}

  <!-- Shoulders / Outfit -->
  <path d="M84 480 C92 382 142 350 200 350 C258 350 308 382 316 480 Z" fill="${shirt}" stroke="#15121D" stroke-width="6" stroke-linejoin="round"/>
  <path d="M166 354 L200 390 L234 354" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-opacity="0.35" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Neck -->
  <rect x="176" y="294" width="48" height="66" rx="20" fill="${skinShadow}" stroke="#15121D" stroke-width="5"/>

  <!-- Ears -->
  <circle cx="138" cy="222" r="15" fill="${p.skinTone}" stroke="#15121D" stroke-width="5"/>
  <circle cx="262" cy="222" r="15" fill="${p.skinTone}" stroke="#15121D" stroke-width="5"/>
  ${earringsSvg}

  <!-- Head -->
  <rect x="140" y="144" width="120" height="158" rx="58" fill="${p.skinTone}" stroke="#15121D" stroke-width="5.5"/>

  <!-- Cheeks -->
  <ellipse cx="164" cy="244" rx="12" ry="7" fill="#FF3D81" opacity="0.22"/>
  <ellipse cx="236" cy="244" rx="12" ry="7" fill="#FF3D81" opacity="0.22"/>

  <!-- Beard -->
  ${beardSvg}

  <!-- Eyes & Brows -->
  <path d="M160 200 Q173 193 186 199" fill="none" stroke="#15121D" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M214 199 Q227 193 240 200" fill="none" stroke="#15121D" stroke-width="4.5" stroke-linecap="round"/>
  <circle cx="173" cy="218" r="6.5" fill="#15121D"/>
  <circle cx="227" cy="218" r="6.5" fill="#15121D"/>
  <circle cx="175" cy="216" r="2" fill="#FFFFFF"/>
  <circle cx="229" cy="216" r="2" fill="#FFFFFF"/>

  <!-- Nose -->
  <path d="M200 218 L195 240 Q200 245 206 242" fill="none" stroke="#15121D" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Smile -->
  <path d="M182 260 Q200 276 218 260" fill="none" stroke="#15121D" stroke-width="4.5" stroke-linecap="round"/>

  <!-- Glasses -->
  ${glassesSvg}

  <!-- Hair front -->
  ${renderHairFront(p)}
</svg>
`;
}

function main() {
  const outDir = path.join(process.cwd(), "public", "avatars");
  fs.mkdirSync(outDir, { recursive: true });

  const allProfiles = [DEMO_USER_SEED, ...SEED_PROFILES];
  allProfiles.forEach((profile, index) => {
    const svg = renderPortraitSvg(profile, index);
    fs.writeFileSync(path.join(outDir, `${profile.id}.svg`), svg, "utf8");
  });

  console.log(`Generated ${allProfiles.length} local portrait SVGs in ${outDir}`);
}

main();

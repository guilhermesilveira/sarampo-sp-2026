import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { geoContains, geoMercator, geoPath } from "d3-geo";
import {
  BASE_EFFECTIVE_IMMUNITY,
  effectiveImmunityPercent,
  simulateTwelveMonths,
} from "../app/measles-model.ts";

const SIZE = 720;
const OUTPUT_DIR = new URL("../public/share/", import.meta.url);
const TEMP_DIR = mkdtempSync(join(tmpdir(), "sarampo-share-gifs-"));
const geometry = JSON.parse(readFileSync(new URL("../app/data/campaign-municipalities.json", import.meta.url), "utf8"));
const mapObject = {
  ...geometry,
  features: geometry.features.map((feature) => ({
    ...feature,
    geometry: {
      ...feature.geometry,
      coordinates: feature.geometry.coordinates.map((ring) => [...ring].reverse()),
    },
  })),
};

const noDose = simulateTwelveMonths(0);
const halfDose = simulateTwelveMonths(50);
const gain = effectiveImmunityPercent(100) - BASE_EFFECTIVE_IMMUNITY;
const uptakeFor95 = Math.ceil((95 - BASE_EFFECTIVE_IMMUNITY) / gain * 100);

const facts = {
  noDoseCases: noDose.projectedCases.toLocaleString("pt-BR"),
  noDosePercent: noDose.infectedPercent,
  halfDoseCases: halfDose.projectedCases.toLocaleString("pt-BR"),
  halfDosePercent: halfDose.infectedPercent,
  avoidedCases: (noDose.projectedCases - halfDose.projectedCases).toLocaleString("pt-BR"),
  uptakeFor95,
};

const palette = {
  ink: "#172a28",
  paper: "#f5f1e8",
  cream: "#ebe4d6",
  white: "#fffdf8",
  coral: "#ee654d",
  coralDark: "#bd3f2d",
  mint: "#b9d5c9",
  green: "#3f8b74",
  pale: "#f6ded4",
};

function xml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function textLines(lines, { x, y, size, color = palette.ink, weight = 700, family = "Helvetica", leading = 1.02, anchor = "start", italic = false }) {
  return `<text x="${x}" y="${y}" fill="${color}" font-family="${family}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ""}>${lines.map((line, index) => `<tspan x="${x}" dy="${index === 0 ? 0 : size * leading}">${xml(line)}</tspan>`).join("")}</text>`;
}

function topicLabel({ dark = false } = {}) {
  return `<text x="672" y="58" fill="${dark ? palette.white : palette.ink}" font-family="Helvetica" font-size="13" font-weight="800" text-anchor="end" letter-spacing="1.8">SARAMPO 2026</text>`;
}

function footnote({ dark = false } = {}) {
  const color = dark ? "#bdcbc7" : "#52635f";
  return `<line x1="48" y1="650" x2="672" y2="650" stroke="${dark ? "#ffffff" : palette.ink}" stroke-opacity=".24"/>
    <text x="48" y="672" fill="${color}" font-family="Helvetica" font-size="11">*Cenário de 12 meses do modelo SIR homogêneo; não é previsão oficial</text>
    <text x="48" y="689" fill="${color}" font-family="Helvetica" font-size="11">nem orientação médica. Premissas e fontes: vacina.matesia.com.br</text>`;
}

function progress(index, dark = false) {
  return Array.from({ length: 5 }, (_, item) => `<rect x="${48 + item * 33}" y="620" width="25" height="4" rx="2" fill="${item === index ? palette.coral : dark ? "#526865" : "#d3ccc0"}"/>`).join("");
}

function shell(content, { background = palette.paper, dark = false, index = 0, extra = "" } = {}) {
  return `<?xml version="1.0" encoding="UTF-8"?>
  <svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
    <rect width="720" height="720" fill="${background}"/>
    ${extra}
    ${topicLabel({ dark })}
    ${content}
    ${progress(index, dark)}
    ${footnote({ dark })}
  </svg>`;
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

function mapGraphic({ x = 280, y = 130, width = 400, height = 430, infectedPercent = facts.noDosePercent, dark = false, seed = 14, outlineOnly = false } = {}) {
  const projection = geoMercator().fitExtent([[x + 10, y + 10], [x + width - 10, y + height - 10]], mapObject);
  const path = geoPath(projection)(mapObject) ?? "";
  const random = seededRandom(seed);
  const cells = [];
  const spacing = Math.max(8, Math.round(width / 42));
  for (let py = y; py < y + height; py += spacing) {
    for (let px = x; px < x + width; px += spacing) {
      const coordinate = projection.invert?.([px + spacing / 2, py + spacing / 2]);
      if (coordinate && geoContains(mapObject, coordinate)) {
        cells.push({ x: px, y: py, rank: random(), tone: random() });
      }
    }
  }
  const ranked = [...cells].sort((a, b) => a.rank - b.rank);
  const redCellCount = Math.round(ranked.length * infectedPercent / 100);
  ranked.forEach((cell, index) => { cell.infected = index < redCellCount; });
  const fill = dark ? "#8fbbaa" : palette.mint;
  const stroke = dark ? "#d8e4df" : palette.white;
  const redArea = outlineOnly ? "" : cells.filter((cell) => cell.infected).map((cell) => `<rect x="${cell.x}" y="${cell.y}" width="${spacing + .5}" height="${spacing + .5}" fill="${cell.tone > .74 ? palette.coralDark : palette.coral}"/>`).join("");
  return `<defs><clipPath id="map-clip-${seed}"><path d="${path}"/></clipPath></defs>
    <path d="${path}" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
    <g clip-path="url(#map-clip-${seed})">${redArea}</g>
    <path d="${path}" fill="none" stroke="${stroke}" stroke-width="4"/>`;
}

function twoColorDots({ x = 75, y = 175, active = facts.uptakeFor95, activeColor = palette.green, inactiveColor = palette.coral, id = "dots" }) {
  const fullActive = Math.floor(active);
  const partialActive = active - fullActive;
  const gradient = partialActive > 0 ? `<defs><linearGradient id="${id}-partial" x1="0" x2="1" y1="0" y2="0"><stop offset="0%" stop-color="${activeColor}"/><stop offset="${(partialActive * 100).toFixed(2)}%" stop-color="${activeColor}"/><stop offset="${(partialActive * 100).toFixed(2)}%" stop-color="${inactiveColor}"/><stop offset="100%" stop-color="${inactiveColor}"/></linearGradient></defs>` : "";
  const dots = Array.from({ length: 100 }, (_, index) => {
    const col = index % 10;
    const row = Math.floor(index / 10);
    const fill = index < fullActive ? activeColor : index === fullActive && partialActive > 0 ? `url(#${id}-partial)` : inactiveColor;
    return `<circle cx="${x + col * 27}" cy="${y + row * 27}" r="8.5" fill="${fill}"/>`;
  }).join("");
  return `${gradient}${dots}`;
}

function legend({ x, y, leftColor, leftText, rightColor, rightText, dark = false }) {
  const color = dark ? "#c9d7d3" : "#52635f";
  return `<circle cx="${x}" cy="${y}" r="6" fill="${leftColor}"/><text x="${x + 13}" y="${y + 4}" fill="${color}" font-family="Helvetica" font-size="12" font-weight="700">${xml(leftText)}</text>
    <circle cx="${x + 170}" cy="${y}" r="6" fill="${rightColor}"/><text x="${x + 183}" y="${y + 4}" fill="${color}" font-family="Helvetica" font-size="12" font-weight="700">${xml(rightText)}</text>`;
}

function impactScene(index) {
  if (index === 0) return shell(`${textLines(["O sarampo", "não espera."], { x: 48, y: 175, size: 72 })}
    ${textLines(["Mas a transmissão muda", "quando a imunidade muda."], { x: 50, y: 355, size: 28, weight: 400, leading: 1.2 })}
    <circle cx="590" cy="266" r="94" fill="none" stroke="${palette.mint}" stroke-width="42"/><circle cx="590" cy="266" r="31" fill="${palette.coral}"/>`, { index });
  if (index === 1) return shell(`${textLines(["Se ninguém tomar", "a nova dose"], { x: 48, y: 145, size: 41 })}
    ${textLines([facts.noDoseCases], { x: 48, y: 330, size: 92, color: palette.coralDark })}
    ${textLines(["infecções* em 12 meses"], { x: 52, y: 365, size: 19, weight: 600 })}
    ${mapGraphic({ x: 365, y: 125, width: 315, height: 390, infectedPercent: facts.noDosePercent, seed: 21 })}`, { index });
  if (index === 2) return shell(`${textLines(["Se metade", "participar"], { x: 48, y: 145, size: 48 })}
    ${textLines([facts.halfDoseCases], { x: 48, y: 330, size: 105, color: palette.green })}
    ${textLines(["infecções* em 12 meses"], { x: 52, y: 367, size: 19, weight: 600 })}
    ${mapGraphic({ x: 365, y: 125, width: 315, height: 390, infectedPercent: facts.halfDosePercent, seed: 22 })}`, { index });
  if (index === 3) return shell(`${textLines(["Para chegar a 95%", "de imunidade efetiva"], { x: 48, y: 135, size: 38 })}
    ${textLines([`≈${facts.uptakeFor95}%`], { x: 395, y: 365, size: 112, color: palette.coralDark })}
    ${textLines(["precisam participar", "da nova dose*"], { x: 400, y: 405, size: 19, weight: 600, leading: 1.2 })}
    ${twoColorDots({ x: 62, y: 232, active: facts.uptakeFor95, activeColor: palette.green, inactiveColor: palette.coral, id: "impact-target" })}
    ${legend({ x: 64, y: 532, leftColor: palette.green, leftText: "PARTICIPAM", rightColor: palette.coral, rightText: "AINDA NÃO" })}`, { index });
  return shell(`${textLines(["Cada dose", "encurta o caminho", "do vírus."], { x: 48, y: 165, size: 59, leading: .98 })}
    <rect x="48" y="440" width="624" height="92" rx="4" fill="${palette.ink}"/>
    ${textLines(["Explore o modelo e confira as fontes"], { x: 78, y: 475, size: 15, color: palette.white, weight: 500 })}
    ${textLines(["vacina.matesia.com.br"], { x: 78, y: 510, size: 23, color: palette.white })}`, { index });
}

function mapScene(index) {
  if (index === 3) return shell(`${textLines(["A diferença no modelo:"], { x: 48, y: 132, size: 36, color: palette.white })}
    ${textLines([facts.avoidedCases], { x: 48, y: 255, size: 98, color: palette.coral })}
    ${textLines(["infecções a menos em 12 meses*"], { x: 52, y: 292, size: 22, color: palette.white, weight: 600 })}
    <text x="184" y="344" text-anchor="middle" fill="#ff8c78" font-family="Helvetica" font-size="14" font-weight="800">0% DE ADESÃO</text>
    <text x="536" y="344" text-anchor="middle" fill="#9fd2bd" font-family="Helvetica" font-size="14" font-weight="800">50% DE ADESÃO</text>
    ${mapGraphic({ x: 66, y: 355, width: 236, height: 225, infectedPercent: facts.noDosePercent, dark: true, seed: 43 })}
    ${mapGraphic({ x: 418, y: 355, width: 236, height: 225, infectedPercent: facts.halfDosePercent, dark: true, seed: 44 })}
    <path d="M325 465h58m-15-15 15 15-15 15" fill="none" stroke="${palette.white}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`, { background: palette.ink, dark: true, index });

  const title = ["Isto não são", "0% de adesão", "50% de adesão", "", "Mude a adesão."][index];
  const subtitle = ["alguns pontos.", `${facts.noDoseCases} infecções*`, `${facts.halfDoseCases} infecções*`, "", "Veja a área mudar."][index];
  const infected = index <= 1 ? facts.noDosePercent : facts.halfDosePercent;
  return shell(`${textLines([title], { x: 48, y: 128, size: index === 0 ? 45 : 38, color: palette.white })}
    ${textLines([subtitle], { x: 48, y: 175, size: index === 0 ? 32 : 25, color: index === 2 ? "#9fd2bd" : "#ff8c78", weight: 700 })}
    ${mapGraphic({ x: 58, y: 194, width: 604, height: 376, infectedPercent: infected, dark: true, seed: 30 + index })}
    <text x="48" y="595" fill="#9fb2ad" font-family="Helvetica" font-size="12">A área vermelha representa a proporção infectada; não a localização dos casos.</text>
    ${index === 4 ? `<rect x="154" y="510" width="412" height="49" rx="24" fill="${palette.coral}"/><text x="360" y="541" text-anchor="middle" fill="${palette.white}" font-family="Helvetica" font-size="19" font-weight="700">vacina.matesia.com.br</text>` : ""}`, { background: palette.ink, dark: true, index, extra: `<circle cx="660" cy="52" r="85" fill="${palette.coral}" opacity=".08"/>` });
}

function compareScene(index) {
  const leftAlpha = index >= 1 ? 1 : .22;
  const rightAlpha = index >= 2 ? 1 : .22;
  const headline = index === 0 ? ["A mesma região.", "Dois caminhos."] : index === 3 ? ["95% de imunidade?", `≈${facts.uptakeFor95}% participam*`] : index === 4 ? ["A diferença", "começa em cada dose."] : ["O contraste", "é do tamanho da adesão."];
  return shell(`${textLines(headline, { x: 48, y: 125, size: index === 3 ? 40 : 45 })}
    <g opacity="${leftAlpha}"><rect x="48" y="240" width="298" height="305" rx="4" fill="${palette.pale}"/>
      <text x="72" y="276" fill="${palette.coralDark}" font-family="Helvetica" font-size="16" font-weight="700">0% DE ADESÃO</text>
      <text x="72" y="360" fill="${palette.coralDark}" font-family="Helvetica" font-size="54" font-weight="700">${facts.noDoseCases}</text>
      <text x="72" y="390" fill="${palette.ink}" font-family="Helvetica" font-size="15">infecções* em 12 meses</text>
      ${Array.from({ length: 38 }, (_, dot) => `<circle cx="${75 + (dot % 10) * 24}" cy="${438 + Math.floor(dot / 10) * 24}" r="7" fill="${dot % 4 === 0 ? palette.coralDark : palette.coral}"/>`).join("")}</g>
    <g opacity="${rightAlpha}"><rect x="374" y="240" width="298" height="305" rx="4" fill="${palette.ink}"/>
      <text x="398" y="276" fill="#9fd2bd" font-family="Helvetica" font-size="16" font-weight="700">50% DE ADESÃO</text>
      <text x="398" y="360" fill="#9fd2bd" font-family="Helvetica" font-size="70" font-weight="700">${facts.halfDoseCases}</text>
      <text x="398" y="390" fill="${palette.white}" font-family="Helvetica" font-size="15">infecções* em 12 meses</text>
      <circle cx="412" cy="455" r="8" fill="${palette.coral}"/></g>
    ${index === 4 ? `<rect x="190" y="565" width="340" height="40" rx="20" fill="${palette.coral}"/><text x="360" y="591" text-anchor="middle" fill="${palette.white}" font-family="Helvetica" font-size="16" font-weight="700">vacina.matesia.com.br</text>` : ""}`, { index });
}

function peopleScene(index) {
  const titles = [
    ["Pense em", "100 pessoas."],
    ["Sem a nova dose:", `${facts.noDosePercent.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} em 100 infectadas*`],
    ["Com metade:", "menos de 1 em 100*"],
    ["Para 95% de", "imunidade efetiva:"],
    [`≈${facts.uptakeFor95} em cada 100`, "participam*"],
  ][index];
  const showsParticipation = index >= 3;
  const active = showsParticipation ? facts.uptakeFor95 : index === 2 ? facts.halfDosePercent : facts.noDosePercent;
  const activeColor = showsParticipation ? palette.green : palette.coral;
  const inactiveColor = showsParticipation ? palette.coral : palette.green;
  return shell(`${textLines(titles, { x: 48, y: 125, size: index === 4 ? 46 : index === 1 ? 35 : 40, color: palette.white, leading: 1.05 })}
    <g transform="translate(0 42)">${twoColorDots({ x: 218, y: 225, active, activeColor, inactiveColor, id: `people-${index}` })}</g>
    ${showsParticipation
      ? legend({ x: 205, y: index === 4 ? 520 : 552, leftColor: palette.green, leftText: "PARTICIPAM", rightColor: palette.coral, rightText: "AINDA NÃO", dark: true })
      : legend({ x: 205, y: 552, leftColor: palette.coral, leftText: "INFECTADAS", rightColor: palette.green, rightText: "NÃO INFECTADAS", dark: true })}
    ${index === 0 ? `<text x="360" y="594" text-anchor="middle" fill="#b9cbc5" font-family="Helvetica" font-size="16">As cores sempre vêm com legenda.</text>` : ""}
    ${index === 4 ? `<rect x="188" y="554" width="344" height="45" rx="23" fill="${palette.coral}"/><text x="360" y="583" text-anchor="middle" fill="${palette.white}" font-family="Helvetica" font-size="17" font-weight="700">vacina.matesia.com.br</text>` : ""}`, { background: palette.ink, dark: true, index });
}

const variants = [
  { slug: "impacto-direto", scene: impactScene, poster: 0 },
  { slug: "mapa-vivo", scene: mapScene, poster: 1 },
  { slug: "lado-a-lado", scene: compareScene, poster: 2 },
  { slug: "cem-pessoas", scene: peopleScene, poster: 4 },
];

mkdirSync(OUTPUT_DIR, { recursive: true });

try {
  for (const variant of variants) {
    const framePaths = [];
    for (let index = 0; index < 5; index += 1) {
      const svgPath = join(TEMP_DIR, `${variant.slug}-${index}.svg`);
      const pngPath = join(TEMP_DIR, `${variant.slug}-${index}.png`);
      writeFileSync(svgPath, variant.scene(index));
      execFileSync("rsvg-convert", ["-w", String(SIZE), "-h", String(SIZE), "-o", pngPath, svgPath]);
      framePaths.push(pngPath);
      if (index === variant.poster) {
        execFileSync("magick", [pngPath, "-strip", new URL(`${variant.slug}.png`, OUTPUT_DIR).pathname]);
      }
    }
    const gifPath = new URL(`${variant.slug}.gif`, OUTPUT_DIR).pathname;
    const args = [];
    const delays = [150, 175, 175, 190, 230];
    framePaths.forEach((frame, index) => args.push("-delay", String(delays[index]), frame));
    args.push("-loop", "0", "-layers", "Optimize", "-colors", "96", "-dither", "FloydSteinberg", gifPath);
    execFileSync("magick", args);
  }
} finally {
  rmSync(TEMP_DIR, { recursive: true, force: true });
}

console.log(JSON.stringify({ ...facts, variants: variants.map(({ slug }) => slug) }, null, 2));

import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { geoContains, geoMercator, geoPath } from "d3-geo";
import {
  BASE_EFFECTIVE_IMMUNITY,
  effectiveImmunityPercent,
  simulateTwelveMonths,
} from "../app/measles-model.ts";
import { SHARE_CAPTIONS } from "../app/share-copy.ts";

const SIZE = 720;
const OUTPUT_DIR = new URL("../public/share/", import.meta.url);
const CAROUSEL_DIR = new URL("../public/share/carrossel/", import.meta.url);
const CAPTION_DIR = new URL("../public/share/legendas/", import.meta.url);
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

const LOGICAL_CELL_COUNT = 100_000;
const LOGICAL_CELL_SPACING = 1.8;
const DISPLAY_BIN_SIZE = 4;
const logicalProjection = geoMercator().fitExtent([[0, 0], [1000, 1000]], mapObject);
const logicalBounds = geoPath(logicalProjection).bounds(mapObject);

function coordinateHash(x, y) {
  let value = Math.imul(x + 1, 0x9E3779B1) ^ Math.imul(y + 1, 0x85EBCA77);
  value = Math.imul(value ^ value >>> 16, 0x7FEB352D);
  value = Math.imul(value ^ value >>> 15, 0x846CA68B);
  return (value ^ value >>> 16) >>> 0;
}

function buildLogicalMap() {
  const candidates = [];
  let gy = 0;
  for (let py = logicalBounds[0][1]; py < logicalBounds[1][1]; py += LOGICAL_CELL_SPACING, gy += 1) {
    let gx = 0;
    for (let px = logicalBounds[0][0]; px < logicalBounds[1][0]; px += LOGICAL_CELL_SPACING, gx += 1) {
      const coordinate = logicalProjection.invert?.([px + LOGICAL_CELL_SPACING / 2, py + LOGICAL_CELL_SPACING / 2]);
      if (coordinate && geoContains(mapObject, coordinate)) {
        candidates.push({ gx, gy, x: px, y: py, hash: coordinateHash(gx, gy) });
      }
    }
  }
  if (candidates.length < LOGICAL_CELL_COUNT) {
    throw new Error(`Logical map has only ${candidates.length} cells; expected at least ${LOGICAL_CELL_COUNT}`);
  }

  const cells = candidates
    .sort((left, right) => left.hash - right.hash)
    .slice(0, LOGICAL_CELL_COUNT)
    .sort((left, right) => left.gy - right.gy || left.gx - right.gx);
  const indexByCoordinate = new Map(cells.map((cell, index) => [`${cell.gx},${cell.gy}`, index]));
  const neighbors = cells.map((cell) => {
    const adjacent = [];
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx === 0 && dy === 0) continue;
        const index = indexByCoordinate.get(`${cell.gx + dx},${cell.gy + dy}`);
        if (index !== undefined) adjacent.push(index);
      }
    }
    return adjacent;
  });
  const binsByCoordinate = new Map();
  cells.forEach((cell, index) => {
    const binX = Math.floor(cell.gx / DISPLAY_BIN_SIZE);
    const binY = Math.floor(cell.gy / DISPLAY_BIN_SIZE);
    const key = `${binX},${binY}`;
    const bin = binsByCoordinate.get(key) ?? { binX, binY, indices: [] };
    bin.indices.push(index);
    binsByCoordinate.set(key, bin);
  });
  return { cells, neighbors, bins: [...binsByCoordinate.values()] };
}

const logicalMap = buildLogicalMap();
const fieldCache = new Map();
const fieldDiagnostics = new Map();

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
    <text x="48" y="672" fill="${color}" font-family="Helvetica" font-size="11">*Modelo independente: não é previsão oficial nem orientação médica.</text>
    <text x="48" y="690" fill="${dark ? palette.white : palette.ink}" font-family="Helvetica" font-size="13" font-weight="800" letter-spacing=".25">FONTES + SIMULADOR: vacina.matesia.com.br</text>`;
}

function progress(index, dark = false) {
  return Array.from({ length: 7 }, (_, item) => `<rect x="${48 + item * 33}" y="620" width="25" height="4" rx="2" fill="${item === index ? palette.coral : dark ? "#526865" : "#d3ccc0"}"/>`).join("");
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

function buildIntensityField(infectedPercent, seed) {
  const cacheKey = `${infectedPercent.toFixed(12)}:${seed}`;
  const cached = fieldCache.get(cacheKey);
  if (cached) return cached;

  const values = new Uint8Array(LOGICAL_CELL_COUNT);
  const active = [];
  const random = seededRandom(seed);
  const targetTenths = Math.round(infectedPercent / 100 * LOGICAL_CELL_COUNT * 10);
  const initialSeeds = Math.min(10, Math.max(1, Math.round(Math.sqrt(targetTenths) / 25)));

  function randomAvailableCell() {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const index = Math.floor(random() * LOGICAL_CELL_COUNT);
      if (values[index] < 10) return index;
    }
    return values.findIndex((value) => value < 10);
  }

  function increment(index) {
    if (values[index] === 0) active.push(index);
    values[index] += 1;
  }

  for (let step = 0; step < targetTenths; step += 1) {
    if (active.length === 0 || step < initialSeeds || random() < 0.00012) {
      increment(randomAvailableCell());
      continue;
    }

    let selected = -1;
    for (let attempt = 0; attempt < 24 && selected < 0; attempt += 1) {
      const parent = active[Math.floor(random() * active.length)];
      const candidates = [parent, ...logicalMap.neighbors[parent]].filter((index) => values[index] < 10);
      if (candidates.length === 0) continue;
      const weights = candidates.map((index) => values[index] > 0 ? 4 + values[index] * 1.4 : 1);
      const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
      let draw = random() * totalWeight;
      for (let index = 0; index < candidates.length; index += 1) {
        draw -= weights[index];
        if (draw <= 0) {
          selected = candidates[index];
          break;
        }
      }
    }
    increment(selected >= 0 ? selected : randomAvailableCell());
  }

  const actualTenths = values.reduce((sum, value) => sum + value, 0);
  if (actualTenths !== targetTenths) {
    throw new Error(`Intensity field mass mismatch: ${actualTenths} !== ${targetTenths}`);
  }
  const bins = logicalMap.bins.map((bin) => {
    const value = bin.indices.reduce((sum, index) => sum + values[index], 0) / (bin.indices.length * 10);
    return { ...bin, value };
  }).filter((bin) => bin.value > 0);
  const result = { bins, targetTenths };
  fieldCache.set(cacheKey, result);
  fieldDiagnostics.set(cacheKey, {
    seed,
    requestedPercent: infectedPercent,
    representedPercent: targetTenths / (LOGICAL_CELL_COUNT * 10) * 100,
    activeLogicalCells: values.reduce((sum, value) => sum + Number(value > 0), 0),
    visibleBins: bins.length,
  });
  return result;
}

function mixHex(from, to, amount) {
  const channel = (color, offset) => Number.parseInt(color.slice(offset, offset + 2), 16);
  const mixed = [1, 3, 5].map((offset) => Math.round(channel(from, offset) + (channel(to, offset) - channel(from, offset)) * amount));
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function mapGraphic({ x = 280, y = 130, width = 400, height = 430, infectedPercent = facts.noDosePercent, dark = false, seed = 14, outlineOnly = false } = {}) {
  const projection = geoMercator().fitExtent([[x + 10, y + 10], [x + width - 10, y + height - 10]], mapObject);
  const path = geoPath(projection)(mapObject) ?? "";
  const projectedBounds = geoPath(projection).bounds(mapObject);
  const scaleX = (projectedBounds[1][0] - projectedBounds[0][0]) / (logicalBounds[1][0] - logicalBounds[0][0]);
  const scaleY = (projectedBounds[1][1] - projectedBounds[0][1]) / (logicalBounds[1][1] - logicalBounds[0][1]);
  const fill = dark ? "#8fbbaa" : palette.mint;
  const stroke = dark ? "#d8e4df" : palette.white;
  const field = outlineOnly ? null : buildIntensityField(infectedPercent, seed);
  const fieldRects = field?.bins.map((bin) => {
    const logicalX = logicalBounds[0][0] + bin.binX * DISPLAY_BIN_SIZE * LOGICAL_CELL_SPACING;
    const logicalY = logicalBounds[0][1] + bin.binY * DISPLAY_BIN_SIZE * LOGICAL_CELL_SPACING;
    const rectX = projectedBounds[0][0] + (logicalX - logicalBounds[0][0]) * scaleX;
    const rectY = projectedBounds[0][1] + (logicalY - logicalBounds[0][1]) * scaleY;
    const rectWidth = DISPLAY_BIN_SIZE * LOGICAL_CELL_SPACING * scaleX + .35;
    const rectHeight = DISPLAY_BIN_SIZE * LOGICAL_CELL_SPACING * scaleY + .35;
    return `<rect x="${rectX.toFixed(2)}" y="${rectY.toFixed(2)}" width="${rectWidth.toFixed(2)}" height="${rectHeight.toFixed(2)}" fill="${mixHex(fill, palette.coralDark, bin.value)}"/>`;
  }).join("") ?? "";
  return `<defs><clipPath id="map-clip-${seed}"><path d="${path}"/></clipPath></defs>
    <path d="${path}" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
    <g clip-path="url(#map-clip-${seed})">${fieldRects}</g>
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

function aiIsNotChatScene(index = 0) {
  return shell(`${textLines(["IA NÃO", "É CHAT."], { x: 48, y: 198, size: 98, color: palette.white, leading: .9 })}
    <line x1="52" y1="410" x2="470" y2="410" stroke="${palette.coral}" stroke-width="10"/>
    ${textLines(["É muito maior."], { x: 50, y: 472, size: 32, color: "#9fd2bd", weight: 600 })}
    <rect x="48" y="524" width="246" height="49" rx="25" fill="${palette.coral}"/>
    ${textLines(["DESLIZE PARA VER →"], { x: 72, y: 555, size: 16, color: palette.white, weight: 800 })}`, { background: palette.ink, dark: true, index, extra: `<circle cx="630" cy="150" r="145" fill="${palette.coral}" opacity=".11"/><circle cx="610" cy="475" r="86" fill="${palette.green}" opacity=".16"/>` });
}

function creativeAiScene(index = 1) {
  const nodes = [
    [505, 190, 19], [586, 232, 13], [632, 316, 24], [552, 354, 17],
    [464, 305, 11], [594, 430, 15], [486, 455, 21], [645, 500, 10],
  ];
  const links = [[0, 1], [0, 4], [1, 2], [2, 3], [2, 5], [3, 4], [3, 5], [4, 6], [5, 6], [5, 7]];
  const network = `<g opacity=".92">${links.map(([from, to]) => `<line x1="${nodes[from][0]}" y1="${nodes[from][1]}" x2="${nodes[to][0]}" y2="${nodes[to][1]}" stroke="#9fd2bd" stroke-width="2" stroke-opacity=".55"/>`).join("")}${nodes.map(([x, y, radius], nodeIndex) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${nodeIndex % 3 === 0 ? palette.coral : "#9fd2bd"}"/>`).join("")}</g>`;
  return shell(`${textLines(["CRIANDO COM IA"], { x: 48, y: 138, size: 42, color: "#9fd2bd", leading: .95 })}
    ${textLines(["SARAMPO", "2026"], { x: 48, y: 235, size: 77, color: palette.white, leading: .9 })}
    ${network}
    <rect x="48" y="455" width="624" height="130" rx="4" fill="${palette.coral}"/>
    ${textLines(["IA ajuda a investigar,", "modelar e comunicar."], { x: 72, y: 492, size: 22, color: palette.white, weight: 800, leading: 1.12 })}
    ${textLines(["CONTINUE DESLIZANDO →"], { x: 72, y: 560, size: 15, color: "#ffe4de", weight: 800 })}`, { background: palette.ink, dark: true, index, extra: `<circle cx="620" cy="120" r="126" fill="${palette.green}" opacity=".12"/>` });
}

function impactScene(index) {
  if (index === 0) return aiIsNotChatScene(index);
  if (index === 1) return creativeAiScene(index);
  const modelIndex = index - 2;
  if (modelIndex === 0) return shell(`${textLines(["O sarampo", "não espera."], { x: 48, y: 175, size: 72 })}
    ${textLines(["Mas a transmissão muda", "quando a imunidade muda."], { x: 50, y: 355, size: 28, weight: 400, leading: 1.2 })}
    <circle cx="590" cy="266" r="94" fill="none" stroke="${palette.mint}" stroke-width="42"/><circle cx="590" cy="266" r="31" fill="${palette.coral}"/>`, { index });
  if (modelIndex === 1) return shell(`${textLines(["Se ninguém tomar", "a nova dose"], { x: 48, y: 145, size: 41 })}
    ${textLines([facts.noDoseCases], { x: 48, y: 330, size: 92, color: palette.coralDark })}
    ${textLines(["infecções* em 12 meses"], { x: 52, y: 365, size: 19, weight: 600 })}
    ${mapGraphic({ x: 365, y: 125, width: 315, height: 390, infectedPercent: facts.noDosePercent, seed: 21 })}`, { index });
  if (modelIndex === 2) return shell(`${textLines(["Se metade", "participar"], { x: 48, y: 145, size: 48 })}
    ${textLines([facts.halfDoseCases], { x: 48, y: 330, size: 105, color: palette.green })}
    ${textLines(["infecções* em 12 meses"], { x: 52, y: 367, size: 19, weight: 600 })}
    ${mapGraphic({ x: 365, y: 125, width: 315, height: 390, infectedPercent: facts.halfDosePercent, seed: 22 })}`, { index });
  if (modelIndex === 3) return shell(`${textLines(["Para chegar a 95%", "de imunidade efetiva"], { x: 48, y: 135, size: 38 })}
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
  if (index === 0) return aiIsNotChatScene(index);
  if (index === 1) return creativeAiScene(index);
  const modelIndex = index - 2;
  if (modelIndex === 3) return shell(`${textLines(["A diferença no modelo:"], { x: 48, y: 132, size: 36, color: palette.white })}
    ${textLines([facts.avoidedCases], { x: 48, y: 255, size: 98, color: palette.coral })}
    ${textLines(["infecções a menos em 12 meses*"], { x: 52, y: 292, size: 22, color: palette.white, weight: 600 })}
    <text x="184" y="344" text-anchor="middle" fill="#ff8c78" font-family="Helvetica" font-size="14" font-weight="800">0% DE ADESÃO</text>
    <text x="536" y="344" text-anchor="middle" fill="#9fd2bd" font-family="Helvetica" font-size="14" font-weight="800">50% DE ADESÃO</text>
    ${mapGraphic({ x: 66, y: 355, width: 236, height: 225, infectedPercent: facts.noDosePercent, dark: true, seed: 43 })}
    ${mapGraphic({ x: 418, y: 355, width: 236, height: 225, infectedPercent: facts.halfDosePercent, dark: true, seed: 44 })}
    <path d="M325 465h58m-15-15 15 15-15 15" fill="none" stroke="${palette.white}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`, { background: palette.ink, dark: true, index });

  const title = ["Isto não são", "0% de adesão", "50% de adesão", "", "Mude a adesão."][modelIndex];
  const subtitle = ["alguns pontos.", `${facts.noDoseCases} infecções*`, `${facts.halfDoseCases} infecções*`, "", "Veja a área mudar."][modelIndex];
  const infected = modelIndex <= 1 ? facts.noDosePercent : facts.halfDosePercent;
  const fieldSeed = modelIndex <= 1 ? 30 : 32;
  return shell(`${textLines([title], { x: 48, y: 128, size: modelIndex === 0 ? 45 : 38, color: palette.white })}
    ${textLines([subtitle], { x: 48, y: 175, size: modelIndex === 0 ? 32 : 25, color: modelIndex === 2 ? "#9fd2bd" : "#ff8c78", weight: 700 })}
    ${mapGraphic({ x: 58, y: 194, width: 604, height: 376, infectedPercent: infected, dark: true, seed: fieldSeed })}
    <text x="48" y="595" fill="#9fb2ad" font-family="Helvetica" font-size="12">A área vermelha representa a proporção infectada; não a localização dos casos.</text>
    ${modelIndex === 4 ? `<rect x="154" y="510" width="412" height="49" rx="24" fill="${palette.coral}"/><text x="360" y="541" text-anchor="middle" fill="${palette.white}" font-family="Helvetica" font-size="19" font-weight="700">vacina.matesia.com.br</text>` : ""}`, { background: palette.ink, dark: true, index, extra: `<circle cx="660" cy="52" r="85" fill="${palette.coral}" opacity=".08"/>` });
}

function compareScene(index) {
  if (index === 0) return aiIsNotChatScene(index);
  if (index === 1) return creativeAiScene(index);
  const modelIndex = index - 2;
  const leftAlpha = modelIndex >= 1 ? 1 : .22;
  const rightAlpha = modelIndex >= 2 ? 1 : .22;
  const headline = modelIndex === 0 ? ["A mesma região.", "Dois caminhos."] : modelIndex === 3 ? ["95% de imunidade?", `≈${facts.uptakeFor95}% participam*`] : modelIndex === 4 ? ["A diferença", "começa em cada dose."] : ["O contraste", "é do tamanho da adesão."];
  return shell(`${textLines(headline, { x: 48, y: 125, size: modelIndex === 3 ? 40 : 45 })}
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
    ${modelIndex === 4 ? `<rect x="190" y="565" width="340" height="40" rx="20" fill="${palette.coral}"/><text x="360" y="591" text-anchor="middle" fill="${palette.white}" font-family="Helvetica" font-size="16" font-weight="700">vacina.matesia.com.br</text>` : ""}`, { index });
}

function peopleScene(index) {
  if (index === 0) return aiIsNotChatScene(index);
  if (index === 1) return creativeAiScene(index);
  const modelIndex = index - 2;
  const titles = [
    ["Pense em", "100 pessoas."],
    ["Sem a nova dose:", `${facts.noDosePercent.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} em 100 infectadas*`],
    ["Com metade:", "menos de 1 em 100*"],
    ["Para 95% de", "imunidade efetiva:"],
    [`≈${facts.uptakeFor95} em cada 100`, "participam*"],
  ][modelIndex];
  const showsParticipation = modelIndex >= 3;
  const active = showsParticipation ? facts.uptakeFor95 : modelIndex === 2 ? facts.halfDosePercent : facts.noDosePercent;
  const activeColor = showsParticipation ? palette.green : palette.coral;
  const inactiveColor = showsParticipation ? palette.coral : palette.green;
  return shell(`${textLines(titles, { x: 48, y: 125, size: modelIndex === 4 ? 46 : modelIndex === 1 ? 35 : 40, color: palette.white, leading: 1.05 })}
    <g transform="translate(0 42)">${twoColorDots({ x: 218, y: 225, active, activeColor, inactiveColor, id: `people-${modelIndex}` })}</g>
    ${showsParticipation
      ? legend({ x: 205, y: modelIndex === 4 ? 520 : 552, leftColor: palette.green, leftText: "PARTICIPAM", rightColor: palette.coral, rightText: "AINDA NÃO", dark: true })
      : legend({ x: 205, y: 552, leftColor: palette.coral, leftText: "INFECTADAS", rightColor: palette.green, rightText: "NÃO INFECTADAS", dark: true })}
    ${modelIndex === 0 ? `<text x="360" y="594" text-anchor="middle" fill="#b9cbc5" font-family="Helvetica" font-size="16">As cores sempre vêm com legenda.</text>` : ""}
    ${modelIndex === 4 ? `<rect x="188" y="554" width="344" height="45" rx="23" fill="${palette.coral}"/><text x="360" y="583" text-anchor="middle" fill="${palette.white}" font-family="Helvetica" font-size="17" font-weight="700">vacina.matesia.com.br</text>` : ""}`, { background: palette.ink, dark: true, index });
}

function animatedMapScene(progress) {
  const uptake = progress * 50;
  const scenario = simulateTwelveMonths(uptake);
  const cases = scenario.projectedCases.toLocaleString("pt-BR");
  const uptakeLabel = Math.round(uptake);
  const valueColor = mixHex(palette.coral, "#9fd2bd", progress);
  const trackWidth = 214;

  return shell(`${textLines(["A adesão muda", "o mapa."], { x: 48, y: 122, size: 40, color: palette.white, leading: .96 })}
    ${textLines([`${uptakeLabel}% DE ADESÃO`], { x: 48, y: 226, size: 17, color: "#9fd2bd", weight: 800 })}
    ${textLines([cases], { x: 48, y: 300, size: cases.length > 6 ? 55 : 66, color: valueColor })}
    ${textLines(["infecções* em 12 meses"], { x: 52, y: 329, size: 14, color: palette.white, weight: 600 })}
    ${mapGraphic({ x: 286, y: 122, width: 382, height: 430, infectedPercent: scenario.infectedPercent, dark: true, seed: 58 })}
    <rect x="48" y="404" width="${trackWidth}" height="8" rx="4" fill="#526865"/>
    <rect x="48" y="404" width="${Math.max(8, trackWidth * progress).toFixed(1)}" height="8" rx="4" fill="${palette.coral}"/>
    <circle cx="${(48 + trackWidth * progress).toFixed(1)}" cy="408" r="12" fill="${palette.white}" stroke="${palette.coral}" stroke-width="5"/>
    <text x="48" y="438" fill="#9fb2ad" font-family="Helvetica" font-size="11" font-weight="700">0%</text>
    <text x="262" y="438" text-anchor="end" fill="#9fb2ad" font-family="Helvetica" font-size="11" font-weight="700">50%</text>
    <text x="48" y="565" fill="#9fb2ad" font-family="Helvetica" font-size="12">As manchas representam intensidade calculada; não a localização dos casos.</text>`, { background: palette.ink, dark: true, index: 3, extra: `<circle cx="660" cy="52" r="85" fill="${palette.coral}" opacity=".08"/>` });
}

function animatedImpactScene(progress) {
  const uptake = progress * 50;
  const scenario = simulateTwelveMonths(uptake);
  const cases = scenario.projectedCases.toLocaleString("pt-BR");
  const relativeImpact = scenario.projectedCases / noDose.projectedCases;
  const impactRadius = 18 + 115 * Math.sqrt(relativeImpact);
  const uptakeLabel = Math.round(uptake);

  return shell(`${textLines(["A transmissão", "muda."], { x: 48, y: 135, size: 58, leading: .94 })}
    ${textLines([cases], { x: 48, y: 325, size: cases.length > 6 ? 86 : 104, color: mixHex(palette.coralDark, palette.green, progress) })}
    ${textLines(["infecções* em 12 meses"], { x: 52, y: 358, size: 17, weight: 700 })}
    <circle cx="556" cy="292" r="133" fill="${palette.mint}" opacity=".72"/>
    <circle cx="556" cy="292" r="${impactRadius.toFixed(1)}" fill="${palette.coral}"/>
    <text x="556" y="500" text-anchor="middle" fill="${palette.ink}" font-family="Helvetica" font-size="15" font-weight="800">${uptakeLabel}% DE ADESÃO</text>
    <rect x="356" y="526" width="270" height="8" rx="4" fill="#d3ccc0"/>
    <rect x="356" y="526" width="${Math.max(8, 270 * progress).toFixed(1)}" height="8" rx="4" fill="${palette.coral}"/>
    <circle cx="${(356 + 270 * progress).toFixed(1)}" cy="530" r="12" fill="${palette.white}" stroke="${palette.coral}" stroke-width="5"/>
    ${textLines(["Quanto maior a adesão,", "menor o impacto calculado."], { x: 48, y: 475, size: 23, weight: 600, leading: 1.2 })}`, { index: 3 });
}

function animatedCompareScene(progress) {
  const uptake = progress * 50;
  const scenario = simulateTwelveMonths(uptake);
  const currentCases = scenario.projectedCases.toLocaleString("pt-BR");
  const avoided = (noDose.projectedCases - scenario.projectedCases).toLocaleString("pt-BR");
  const uptakeLabel = Math.round(uptake);

  return shell(`${textLines(["A mesma região.", "Dois caminhos."], { x: 48, y: 118, size: 42, leading: .96 })}
    <rect x="48" y="230" width="298" height="270" rx="4" fill="${palette.pale}"/>
    <text x="72" y="269" fill="${palette.coralDark}" font-family="Helvetica" font-size="16" font-weight="800">SEM NOVA DOSE</text>
    <text x="72" y="359" fill="${palette.coralDark}" font-family="Helvetica" font-size="54" font-weight="800">${facts.noDoseCases}</text>
    <text x="72" y="389" fill="${palette.ink}" font-family="Helvetica" font-size="14" font-weight="600">infecções* em 12 meses</text>
    <rect x="374" y="230" width="298" height="270" rx="4" fill="${palette.ink}"/>
    <text x="398" y="269" fill="#9fd2bd" font-family="Helvetica" font-size="16" font-weight="800">${uptakeLabel}% DE ADESÃO</text>
    <text x="398" y="359" fill="#9fd2bd" font-family="Helvetica" font-size="${currentCases.length > 6 ? 54 : 66}" font-weight="800">${currentCases}</text>
    <text x="398" y="389" fill="${palette.white}" font-family="Helvetica" font-size="14" font-weight="600">infecções* em 12 meses</text>
    <rect x="398" y="435" width="240" height="7" rx="4" fill="#526865"/>
    <rect x="398" y="435" width="${Math.max(7, 240 * progress).toFixed(1)}" height="7" rx="4" fill="${palette.coral}"/>
    <rect x="48" y="528" width="624" height="70" rx="4" fill="${palette.coral}"/>
    <text x="72" y="558" fill="#ffe4de" font-family="Helvetica" font-size="12" font-weight="800">DIFERENÇA CALCULADA</text>
    <text x="72" y="584" fill="${palette.white}" font-family="Helvetica" font-size="24" font-weight="800">${avoided} infecções a menos*</text>`, { index: 3 });
}

function animatedPeopleScene(progress) {
  const uptake = progress * 50;
  const scenario = simulateTwelveMonths(uptake);
  const infected = scenario.infectedPercent;
  const infectedLabel = infected < .1 ? "menos de 0,1" : infected.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  const uptakeLabel = Math.round(uptake);

  return shell(`${textLines(["Em cada", "100 pessoas"], { x: 48, y: 116, size: 44, color: palette.white, leading: .92 })}
    ${textLines([infectedLabel], { x: 475, y: 126, size: infected < .1 ? 32 : 60, color: palette.coral, weight: 800 })}
    ${textLines(["infectadas*"], { x: 480, y: 158, size: 15, color: palette.white, weight: 700 })}
    ${twoColorDots({ x: 224, y: 222, active: infected, activeColor: palette.coral, inactiveColor: palette.green, id: `animated-people-${Math.round(progress * 100)}` })}
    ${legend({ x: 194, y: 504, leftColor: palette.coral, leftText: "INFECTADAS", rightColor: palette.green, rightText: "NÃO INFECTADAS", dark: true })}
    <text x="48" y="556" fill="#9fd2bd" font-family="Helvetica" font-size="15" font-weight="800">${uptakeLabel}% DE ADESÃO</text>
    <rect x="205" y="550" width="418" height="8" rx="4" fill="#526865"/>
    <rect x="205" y="550" width="${Math.max(8, 418 * progress).toFixed(1)}" height="8" rx="4" fill="${palette.coral}"/>
    <circle cx="${(205 + 418 * progress).toFixed(1)}" cy="554" r="12" fill="${palette.white}" stroke="${palette.coral}" stroke-width="5"/>`, { background: palette.ink, dark: true, index: 3, extra: `<circle cx="660" cy="52" r="85" fill="${palette.green}" opacity=".12"/>` });
}

function renderAnimatedVideo(slug, scene) {
  const videoFrameDir = join(TEMP_DIR, `${slug}-video`);
  mkdirSync(videoFrameDir, { recursive: true });
  const uniqueFrames = Array.from({ length: 31 }, (_, index) => {
    const framePath = join(videoFrameDir, `source-${String(index).padStart(2, "0")}.png`);
    const svgPath = join(videoFrameDir, `source-${String(index).padStart(2, "0")}.svg`);
    writeFileSync(svgPath, scene(index / 30));
    execFileSync("rsvg-convert", ["-w", String(SIZE), "-h", String(SIZE), "-o", framePath, svgPath]);
    return framePath;
  });
  const videoSequence = [
    ...Array(15).fill(0),
    ...Array.from({ length: 31 }, (_, index) => index),
    ...Array(18).fill(30),
    ...Array.from({ length: 30 }, (_, index) => 29 - index),
    ...Array(12).fill(0),
  ];
  videoSequence.forEach((sourceIndex, frameIndex) => {
    copyFileSync(uniqueFrames[sourceIndex], join(videoFrameDir, `frame-${String(frameIndex).padStart(3, "0")}.png`));
  });
  execFileSync("ffmpeg", [
    "-y", "-hide_banner", "-loglevel", "error",
    "-framerate", "15", "-i", join(videoFrameDir, "frame-%03d.png"),
    "-r", "30", "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
    "-movflags", "+faststart", "-pix_fmt", "yuv420p",
    new URL(`${slug}-animado.mp4`, OUTPUT_DIR).pathname,
  ]);
}

const variants = [
  { slug: "impacto-direto", scene: impactScene, poster: 2 },
  { slug: "mapa-vivo", scene: mapScene, poster: 3 },
  { slug: "lado-a-lado", scene: compareScene, poster: 4 },
  { slug: "cem-pessoas", scene: peopleScene, poster: 6 },
];

mkdirSync(OUTPUT_DIR, { recursive: true });
mkdirSync(CAROUSEL_DIR, { recursive: true });
mkdirSync(CAPTION_DIR, { recursive: true });
for (const caption of SHARE_CAPTIONS) {
  writeFileSync(new URL(`${caption.slug}.txt`, CAPTION_DIR), `${caption.text}\n`);
}

try {
  for (const variant of variants) {
    const carouselVariantDir = new URL(`${variant.slug}/`, CAROUSEL_DIR);
    mkdirSync(carouselVariantDir, { recursive: true });
    const framePaths = [];
    for (let index = 0; index < 7; index += 1) {
      const svgPath = join(TEMP_DIR, `${variant.slug}-${index}.svg`);
      const pngPath = join(TEMP_DIR, `${variant.slug}-${index}.png`);
      writeFileSync(svgPath, variant.scene(index));
      execFileSync("rsvg-convert", ["-w", String(SIZE), "-h", String(SIZE), "-o", pngPath, svgPath]);
      copyFileSync(pngPath, new URL(`${String(index + 1).padStart(2, "0")}.png`, carouselVariantDir));
      if (variant.slug === "impacto-direto" && index === 0) {
        copyFileSync(pngPath, new URL("ia-nao-e-chat.png", OUTPUT_DIR));
      }
      if (variant.slug === "impacto-direto" && index === 1) {
        copyFileSync(pngPath, new URL("criando-com-ia.png", OUTPUT_DIR));
      }
      framePaths.push(pngPath);
      if (index === variant.poster) {
        execFileSync("magick", [pngPath, "-strip", new URL(`${variant.slug}.png`, OUTPUT_DIR).pathname]);
      }
    }
    const gifPath = new URL(`${variant.slug}.gif`, OUTPUT_DIR).pathname;
    const args = [];
    const delays = [220, 220, 150, 175, 175, 190, 230];
    framePaths.forEach((frame, index) => args.push("-delay", String(delays[index]), frame));
    args.push("-loop", "0", "-layers", "Optimize", "-colors", "96", "-dither", "FloydSteinberg", gifPath);
    execFileSync("magick", args);

  }

  renderAnimatedVideo("impacto-direto", animatedImpactScene);
  renderAnimatedVideo("mapa-vivo", animatedMapScene);
  renderAnimatedVideo("lado-a-lado", animatedCompareScene);
  renderAnimatedVideo("cem-pessoas", animatedPeopleScene);
} finally {
  rmSync(TEMP_DIR, { recursive: true, force: true });
}

console.log(JSON.stringify({
  ...facts,
  logicalMapCells: logicalMap.cells.length,
  intensityFields: [...fieldDiagnostics.values()],
  variants: variants.map(({ slug }) => slug),
}, null, 2));

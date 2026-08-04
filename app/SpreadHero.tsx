"use client";

import { useMemo, useState } from "react";
import { geoContains, geoMercator, geoPath, type GeoPermissibleObjects } from "d3-geo";
import campaignMunicipalities from "./data/campaign-municipalities.json";

const MAP_WIDTH = 760;
const MAP_HEIGHT = 520;
const R0 = 14;
const BASE_IMMUNITY = 87.8;
const BASE_SUSCEPTIBLE = 100 - BASE_IMMUNITY;
const CAMPAIGN_POPULATION = 14_095_215;
const CAMPAIGN_EFFECTIVENESS = 0.95;
const INITIAL_INFECTIOUS = 16;
const MODEL_DAYS = 365;
const CAMPAIGN_DAYS = 90;
const GENERATION_DAYS = 14;

function format(value: number, digits = 1) {
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function formatPercent(value: number) {
  const digits = value < 0.01 ? 3 : value < 1 ? 2 : 1;
  return `${format(value, digits)}%`;
}

function formatPeople(value: number) {
  if (value >= 1_000_000) return `${format(value / 1_000_000, 2)} milhões`;
  if (value >= 1_000) return `${format(value / 1_000, 1)} mil`;
  return format(value, 0);
}

function simulateTwelveMonths(uptakePercent: number) {
  const uptake = uptakePercent / 100;
  const initialSusceptible = CAMPAIGN_POPULATION * (BASE_SUSCEPTIBLE / 100);
  const plannedImmunizations = initialSusceptible * uptake * CAMPAIGN_EFFECTIVENESS;
  const dailyImmunizations = plannedImmunizations / CAMPAIGN_DAYS;
  let susceptible = initialSusceptible;
  let infectious = INITIAL_INFECTIOUS;
  let cumulativeInfections = INITIAL_INFECTIOUS;
  let reAfterCampaign = R0 * (susceptible / CAMPAIGN_POPULATION);
  const gamma = 1 / GENERATION_DAYS;
  const beta = R0 * gamma;
  const timeStep = 0.25;

  for (let day = 0; day < MODEL_DAYS; day += timeStep) {
    const newImmunizations = day < CAMPAIGN_DAYS
      ? Math.min(susceptible, dailyImmunizations * timeStep)
      : 0;
    susceptible -= newImmunizations;

    const newInfections = Math.min(
      susceptible,
      beta * susceptible * infectious / CAMPAIGN_POPULATION * timeStep,
    );
    const recoveries = gamma * infectious * timeStep;
    susceptible -= newInfections;
    infectious += newInfections - recoveries;
    cumulativeInfections += newInfections;

    if (day < CAMPAIGN_DAYS && day + timeStep >= CAMPAIGN_DAYS) {
      reAfterCampaign = R0 * (susceptible / CAMPAIGN_POPULATION);
    }
  }

  return {
    re: reAfterCampaign,
    projectedCases: Math.round(cumulativeInfections),
    infectedPercent: cumulativeInfections / CAMPAIGN_POPULATION * 100,
  };
}

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

export function SpreadHero() {
  const [newDoseUptake, setNewDoseUptake] = useState(0);

  const map = useMemo(() => {
    const rewoundMunicipalities = {
      ...campaignMunicipalities,
      features: campaignMunicipalities.features.map((feature) => ({
        ...feature,
        geometry: {
          ...feature.geometry,
          coordinates: feature.geometry.coordinates.map((ring) => [...ring].reverse()),
        },
      })),
    };
    const mapObject = rewoundMunicipalities as unknown as GeoPermissibleObjects;
    const projection = geoMercator().fitExtent(
      [[28, 28], [MAP_WIDTH - 28, MAP_HEIGHT - 28]],
      mapObject,
    );
    const pathGenerator = geoPath(projection);
    const path = pathGenerator(mapObject) ?? "";
    const featurePaths = rewoundMunicipalities.features.map((feature) => ({
      code: feature.properties.codarea,
      name: feature.properties.name,
      path: pathGenerator(feature as unknown as GeoPermissibleObjects) ?? "",
    }));
    const labels = [
      { name: "Guarulhos", coordinate: [-46.45, -23.39] as [number, number] },
      { name: "São Paulo", coordinate: [-46.68, -23.64] as [number, number] },
      { name: "São Bernardo", coordinate: [-46.54, -23.83] as [number, number] },
    ].map((label) => ({ ...label, point: projection(label.coordinate) ?? [0, 0] }));
    const random = seededRandom(3504 + newDoseUptake * 7919);
    const cells: Array<{ x: number; y: number; radius: number; rank: number; tone: number }> = [];
    const spacing = 21;

    for (let y = 35; y < MAP_HEIGHT - 35; y += spacing) {
      for (let x = 35; x < MAP_WIDTH - 35; x += spacing) {
        const jitteredX = x + (random() - 0.5) * 8;
        const jitteredY = y + (random() - 0.5) * 8;
        const coordinate = projection.invert?.([jitteredX, jitteredY]);
        if (coordinate && geoContains(mapObject, coordinate)) {
          cells.push({
            x: jitteredX,
            y: jitteredY,
            radius: 9.5 + random() * 2.5,
            rank: random(),
            tone: random(),
          });
        }
      }
    }

    const ranked = [...cells].sort((a, b) => a.rank - b.rank);
    ranked.forEach((cell, index) => {
      cell.rank = (index + 0.5) / ranked.length;
    });

    return { path, featurePaths, labels, cells };
  }, [newDoseUptake]);

  const result = useMemo(() => {
    const uptake = newDoseUptake / 100;
    const newlyImmunized = BASE_SUSCEPTIBLE * uptake * CAMPAIGN_EFFECTIVENESS;
    const projection = simulateTwelveMonths(newDoseUptake);

    if (projection.re < 1) {
      return {
        newlyImmunized,
        ...projection,
        key: "A",
        name: "contenção matemática",
        reading: "Em 12 meses, a cadeia perde força no SIR homogêneo.",
      };
    }

    return {
      newlyImmunized,
      ...projection,
      key: "B",
      name: "transmissão sustentada",
      reading: "Em 12 meses, a cadeia continua crescendo no SIR homogêneo.",
    };
  }, [newDoseUptake]);

  return (
    <section className={`spread-hero scenario-${result.key.toLowerCase()}`} id="inicio">
      <div className="spread-hero-copy">
        <div className="eyebrow"><span /> Projeção de 12 meses · 3 municípios</div>
        <h1>Se mais pessoas tomam a nova dose,<br /><em>menos gente se infecta.</em></h1>
        <p className="hero-copy">
          Escolha qual parcela do público de 6 meses a 59 anos participa da campanha em São Paulo, Guarulhos e São Bernardo do Campo.
        </p>

        <div className="coverage-control">
          <label htmlFor="hero-coverage">
            <span>Quantos tomam a nova dose?</span>
            <strong>{format(newDoseUptake, 0)}%</strong>
          </label>
          <p>Hipótese do modelo: adesão distribuída em 3 meses, ⅓ por mês</p>
          <input
            id="hero-coverage"
            type="range"
            min="0"
            max="100"
            step="1"
            value={newDoseUptake}
            onChange={(event) => setNewDoseUptake(Number(event.target.value))}
          />
          <div className="coverage-range"><span>0%</span><span>≈44% → Re 1 no mês 3</span><span>100%</span></div>
        </div>

        <div className="hero-metrics" aria-live="polite">
          <div><span>Imunidade nova</span><strong>+{format(result.newlyImmunized, 2)} pp</strong></div>
          <div><span>Re no mês 3</span><strong>{format(result.re, 2)}</strong></div>
          <div><span>Horizonte</span><strong>12 meses</strong></div>
        </div>
      </div>

      <div className="map-stage">
        <div className="scenario-heading">
          <span className="scenario-letter">{result.key}</span>
          <div><small>Cenário {result.key}</small><strong>{result.name}</strong></div>
        </div>

        <div className="map-number">
          <strong>{formatPeople(result.projectedCases)}</strong>
          <span>pessoas infectadas*<br />em 12 meses</span>
        </div>

        <svg
          className="sp-map"
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          role="img"
          aria-label={`Mapa de São Paulo, Guarulhos e São Bernardo do Campo: ${formatPercent(result.infectedPercent)} da população combinada aparece em manchas vermelhas aleatórias após 12 meses no cenário ${result.key}. As manchas não indicam bairros ou locais reais.`}
        >
          <defs>
            <clipPath id="sp-state-clip">
              <path d={map.path} />
            </clipPath>
            <pattern id="map-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(23,42,40,.12)" strokeWidth="1" />
            </pattern>
          </defs>

          {map.featurePaths.map((feature) => (
            <path key={feature.code} d={feature.path} fill="#a8cfbf" stroke="#e6efe9" strokeWidth="3" />
          ))}
          <g clipPath="url(#sp-state-clip)">
            <rect x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#map-grid)" />
            {map.cells.map((cell, index) => (
              <circle
                key={`${newDoseUptake}-${index}`}
                cx={cell.x}
                cy={cell.y}
                r={cell.radius}
                fill={cell.tone > 0.68 ? "#c9362b" : "#ee654d"}
                opacity={cell.rank <= result.infectedPercent / 100 ? 0.96 : 0}
                className="infection-cell"
              />
            ))}
          </g>
          {map.featurePaths.map((feature) => (
            <path key={`${feature.code}-outline`} d={feature.path} fill="none" stroke="#e6efe9" strokeWidth="3" />
          ))}
          {map.labels.map((label) => (
            <g className="map-city-label" key={label.name} transform={`translate(${label.point[0]} ${label.point[1]})`}>
              <circle r="3" />
              <text y="-10">{label.name}</text>
            </g>
          ))}
        </svg>

        <div className="projection-summary" aria-live="polite">
          <span>Parcela da população combinada</span>
          <strong>{formatPercent(result.infectedPercent)}</strong>
          <p>{result.reading}</p>
        </div>
      </div>

      <div className="hero-disclaimer">
        <strong>É um SIR homogêneo, não orientação médica.</strong>
        <p>*A adesão selecionada entra uniformemente nos primeiros 90 dias — ⅓ por mês. As manchas equivalem à porcentagem prevista para 14.095.215 habitantes e são redistribuídas aleatoriamente a cada mudança do slider: não apontam bairros nem trajetórias reais.</p>
        <a href="#metodo">Entender a fórmula ↓</a>
      </div>
    </section>
  );
}

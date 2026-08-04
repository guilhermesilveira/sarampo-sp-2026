"use client";

import { useMemo, useState } from "react";
import { geoMercator, geoPath, type GeoPermissibleObjects } from "d3-geo";
import spState from "./data/sp-state.json";

const MAP_WIDTH = 760;
const MAP_HEIGHT = 520;
const R0 = 14;
const BASE_IMMUNITY = 87.8;
const BASE_SUSCEPTIBLE = 100 - BASE_IMMUNITY;
const TARGET_POPULATION = 9_800_000;
const CAMPAIGN_EFFECTIVENESS = 0.95;

function format(value: number, digits = 1) {
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function SpreadHero() {
  const [newDoseUptake, setNewDoseUptake] = useState(0);

  const mapPath = useMemo(() => {
    const rewoundState = {
      ...spState,
      features: spState.features.map((feature) => ({
        ...feature,
        geometry: {
          ...feature.geometry,
          coordinates: feature.geometry.coordinates.map((polygon) =>
            polygon.map((ring) => [...ring].reverse()),
          ),
        },
      })),
    };
    const mapObject = rewoundState as unknown as GeoPermissibleObjects;
    const projection = geoMercator().fitExtent(
      [[28, 28], [MAP_WIDTH - 28, MAP_HEIGHT - 28]],
      mapObject,
    );
    return geoPath(projection)(mapObject) ?? "";
  }, []);

  const result = useMemo(() => {
    const uptake = newDoseUptake / 100;
    const newlyImmunized = BASE_SUSCEPTIBLE * uptake * CAMPAIGN_EFFECTIVENESS;
    const effectiveImmunity = BASE_IMMUNITY + newlyImmunized;
    const susceptible = BASE_SUSCEPTIBLE - newlyImmunized;
    const re = R0 * (susceptible / 100);
    const baseRe = R0 * (BASE_SUSCEPTIBLE / 100);
    const spreadIndex = re < 1
      ? clamp(re * 40, 3, 40)
      : clamp(40 + ((re - 1) / (baseRe - 1)) * 60, 40, 100);
    const doses = TARGET_POPULATION * uptake;

    if (re < 1) {
      return {
        newlyImmunized,
        effectiveImmunity,
        susceptible,
        re,
        spreadIndex,
        doses,
        key: "A",
        name: "contenção matemática",
        reading: "Com esse alcance, o Re cai abaixo de 1 no modelo homogêneo.",
      };
    }

    return {
      newlyImmunized,
      effectiveImmunity,
      susceptible,
      re,
      spreadIndex,
      doses,
      key: "B",
      name: "transmissão sustentada",
      reading: "Com esse alcance, o modelo ainda mantém Re acima de 1.",
    };
  }, [newDoseUptake]);

  const redWidth = MAP_WIDTH * (result.spreadIndex / 100);
  const transitionStart = clamp(redWidth - 55, 0, MAP_WIDTH);
  const transitionWidth = Math.min(110, MAP_WIDTH - transitionStart);

  return (
    <section className={`spread-hero scenario-${result.key.toLowerCase()}`} id="inicio">
      <div className="spread-hero-copy">
        <div className="eyebrow"><span /> Simulador visual · São Paulo</div>
        <h1>Se mais pessoas tomam a nova dose,<br /><em>o espaço do vírus diminui.</em></h1>
        <p className="hero-copy">
          Escolha qual parcela do público de 6 meses a 59 anos participa da campanha. O mapa traduz o efeito calculado do verde ao vermelho.
        </p>

        <div className="coverage-control">
          <label htmlFor="hero-coverage">
            <span>Quantos tomam a nova dose?</span>
            <strong>{format(newDoseUptake, 0)}%</strong>
          </label>
          <p>Percentual das pessoas de 6 meses a 59 anos na campanha</p>
          <input
            id="hero-coverage"
            type="range"
            min="0"
            max="100"
            step="1"
            value={newDoseUptake}
            onChange={(event) => setNewDoseUptake(Number(event.target.value))}
          />
          <div className="coverage-range"><span>0%</span><span>≈44% leva Re a 1</span><span>100%</span></div>
        </div>

        <div className="hero-metrics" aria-live="polite">
          <div><span>Doses calculadas</span><strong>{result.doses >= 1_000_000 ? `${format(result.doses / 1_000_000, 2)} mi` : `${format(result.doses / 1_000, 0)} mil`}</strong></div>
          <div><span>Imunidade nova</span><strong>+{format(result.newlyImmunized, 2)} pp</strong></div>
          <div><span>Re teórico</span><strong>{format(result.re, 2)}</strong></div>
        </div>
      </div>

      <div className="map-stage">
        <div className="scenario-heading">
          <span className="scenario-letter">{result.key}</span>
          <div><small>Cenário visual {result.key}</small><strong>{result.name}</strong></div>
        </div>

        <div className="map-number">
          <strong>{format(result.spreadIndex, 0)}%</strong>
          <span>do mapa<br />avermelhado*</span>
        </div>

        <svg
          className="sp-map"
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          role="img"
          aria-labelledby="sp-map-title sp-map-description"
        >
          <title id="sp-map-title">Mapa do estado de São Paulo no cenário {result.key}</title>
          <desc id="sp-map-description">{format(result.spreadIndex, 0)} por cento do mapa está representado em vermelho como escala visual. A coloração é ilustrativa e não indica municípios infectados.</desc>
          <defs>
            <clipPath id="sp-state-clip">
              <path d={mapPath} />
            </clipPath>
            <linearGradient id="spread-transition" x1="0" x2="1">
              <stop offset="0%" stopColor="#dc4b37" />
              <stop offset="58%" stopColor="#ee654d" />
              <stop offset="100%" stopColor="#b9d5c9" stopOpacity="0" />
            </linearGradient>
            <pattern id="map-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(23,42,40,.12)" strokeWidth="1" />
            </pattern>
          </defs>

          <path d={mapPath} fill="#a8cfbf" stroke="#172a28" strokeWidth="3" />
          <g clipPath="url(#sp-state-clip)">
            <rect x="0" y="0" width={redWidth} height={MAP_HEIGHT} fill="#dc4b37" className="spread-fill" />
            <rect x={transitionStart} y="0" width={transitionWidth} height={MAP_HEIGHT} fill="url(#spread-transition)" className="spread-fill" />
            <rect x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#map-grid)" />
          </g>
          <path d={mapPath} fill="none" stroke="#172a28" strokeWidth="3" />
        </svg>

        <div className="map-legend" aria-hidden="true">
          <span>menor potencial</span><i /><span>maior potencial</span>
        </div>
        <p className="scenario-reading">{result.reading}</p>
      </div>

      <div className="hero-disclaimer">
        <strong>É uma escala matemática, não orientação médica.</strong>
        <p>*O percentual avermelhado é uma escala normalizada a partir do Re — não a parcela do território ou da população que será infectada. A malha é do IBGE; a cor não aponta municípios reais nem faz uma previsão oficial.</p>
        <a href="#metodo">Entender a fórmula ↓</a>
      </div>
    </section>
  );
}

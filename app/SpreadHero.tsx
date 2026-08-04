"use client";

import { useMemo, useState } from "react";
import { geoMercator, geoPath, type GeoPermissibleObjects } from "d3-geo";
import spState from "./data/sp-state.json";

const MAP_WIDTH = 760;
const MAP_HEIGHT = 520;
const DOSE_GAP = 7.16;
const R0 = 14;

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
  const [coverageD2, setCoverageD2] = useState(83.63);

  const mapPath = useMemo(() => {
    const mapObject = spState as unknown as GeoPermissibleObjects;
    const projection = geoMercator().fitExtent(
      [[28, 28], [MAP_WIDTH - 28, MAP_HEIGHT - 28]],
      mapObject,
    );
    return geoPath(projection)(mapObject) ?? "";
  }, []);

  const result = useMemo(() => {
    const coverageD1 = Math.min(100, coverageD2 + DOSE_GAP);
    const effectiveImmunity = coverageD2 * 0.97 + (coverageD1 - coverageD2) * 0.93;
    const susceptible = 100 - effectiveImmunity;
    const re = R0 * (susceptible / 100);
    const spreadIndex = clamp(((re - 0.6) / 2.4) * 100, 4, 96);

    if (re < 1) {
      return {
        coverageD1,
        effectiveImmunity,
        susceptible,
        re,
        spreadIndex,
        key: "A",
        name: "contenção matemática",
        reading: "A cadeia tende a perder força no modelo homogêneo.",
      };
    }

    if (re < 2.5) {
      return {
        coverageD1,
        effectiveImmunity,
        susceptible,
        re,
        spreadIndex,
        key: "B",
        name: "transmissão sustentada",
        reading: "A cadeia encontra espaço para continuar crescendo.",
      };
    }

    return {
      coverageD1,
      effectiveImmunity,
      susceptible,
      re,
      spreadIndex,
      key: "C",
      name: "expansão acelerada",
      reading: "A cadeia cresce rapidamente no modelo homogêneo.",
    };
  }, [coverageD2]);

  const redWidth = MAP_WIDTH * (result.spreadIndex / 100);
  const transitionStart = clamp(redWidth - 55, 0, MAP_WIDTH);
  const transitionWidth = Math.min(110, MAP_WIDTH - transitionStart);

  return (
    <section className={`spread-hero scenario-${result.key.toLowerCase()}`} id="inicio">
      <div className="spread-hero-copy">
        <div className="eyebrow"><span /> Simulador visual · São Paulo</div>
        <h1>Se a cobertura muda,<br /><em>o espaço do vírus muda.</em></h1>
        <p className="hero-copy">
          Mova a cobertura com duas doses. O mapa traduz o Re calculado em uma escala visual do verde ao vermelho.
        </p>

        <div className="coverage-control">
          <label htmlFor="hero-coverage">
            <span>Cobertura com duas doses</span>
            <strong>{format(coverageD2, 2)}%</strong>
          </label>
          <input
            id="hero-coverage"
            type="range"
            min="70"
            max="98"
            step="0.01"
            value={coverageD2}
            onChange={(event) => setCoverageD2(Number(event.target.value))}
          />
          <div className="coverage-range"><span>70%</span><span>base: 83,63%</span><span>98%</span></div>
        </div>

        <div className="hero-metrics" aria-live="polite">
          <div><span>Imunidade efetiva</span><strong>{format(result.effectiveImmunity)}%</strong></div>
          <div><span>Re teórico</span><strong>{format(result.re, 2)}</strong></div>
          <div><span>Próxima geração</span><strong>10 → {format(result.re * 10, 0)}</strong></div>
        </div>
      </div>

      <div className="map-stage">
        <div className="scenario-heading">
          <span className="scenario-letter">{result.key}</span>
          <div><small>Cenário visual {result.key}</small><strong>{result.name}</strong></div>
        </div>

        <div className="map-number">
          <strong>{format(result.spreadIndex, 0)}%</strong>
          <span>índice visual<br />de propagação</span>
        </div>

        <svg
          className="sp-map"
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          role="img"
          aria-labelledby="sp-map-title sp-map-description"
        >
          <title id="sp-map-title">Mapa do estado de São Paulo no cenário {result.key}</title>
          <desc id="sp-map-description">{format(result.spreadIndex, 0)} por cento do índice visual está representado em vermelho. A coloração é ilustrativa e não indica municípios infectados.</desc>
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
        <p>O percentual avermelhado representa um índice visual normalizado a partir do Re — não a parcela do território ou da população que será infectada. A malha é do IBGE; a cor não aponta municípios reais nem faz uma previsão oficial.</p>
        <a href="#metodo">Entender a fórmula ↓</a>
      </div>
    </section>
  );
}

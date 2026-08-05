"use client";

import { useMemo, useState } from "react";
import {
  BASE_DOSE_GROUPS,
  BASE_EFFECTIVE_IMMUNITY,
  BREAKTHROUGH_TRANSMISSION_RANGE,
  DEFAULT_BREAKTHROUGH_TRANSMISSION,
  effectiveImmunityPercent,
  effectiveReAfterCampaign,
  ONE_DOSE_EFFECTIVENESS,
  TWO_DOSE_EFFECTIVENESS,
} from "./measles-model";

function pct(value: number, digits = 1) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function ModelExplorer() {
  const [uptake, setUptake] = useState(0);
  const [r0, setR0] = useState(14);
  const [breakthroughTransmission, setBreakthroughTransmission] = useState(DEFAULT_BREAKTHROUGH_TRANSMISSION * 100);

  const result = useMemo(() => {
    const baselineImmunity = BASE_EFFECTIVE_IMMUNITY;
    const immunity = effectiveImmunityPercent(uptake);
    const newImmunity = immunity - baselineImmunity;
    const susceptible = 100 - immunity;
    const re = effectiveReAfterCampaign(uptake, r0, breakthroughTransmission / 100);
    const threshold = (1 - 1 / r0) * 100;
    return { baselineImmunity, newImmunity, immunity, susceptible, re, threshold };
  }, [uptake, r0, breakthroughTransmission]);

  return (
    <div className="explorer">
      <div className="controls">
        <div className="control-group">
          <label htmlFor="uptake"><span>6 meses a 59 anos que tomam a dose nova</span><strong>{pct(uptake, 0)}%</strong></label>
          <input id="uptake" type="range" min="0" max="100" step="1" value={uptake} onChange={(event) => setUptake(Number(event.target.value))} />
          <div className="range-labels"><span>0%</span><span>100%</span></div>
        </div>
        <div className="control-group">
          <label htmlFor="r0"><span>R₀ assumido</span><strong>{pct(r0, 1)}</strong></label>
          <input id="r0" type="range" min="12" max="18" step="0.1" value={r0} onChange={(event) => setR0(Number(event.target.value))} />
          <div className="range-labels"><span>12</span><span>18</span></div>
        </div>
        <div className="control-group">
          <label htmlFor="breakthrough"><span>Transmissão se vacinado pegar</span><strong>{pct(breakthroughTransmission, 0)}%</strong></label>
          <input id="breakthrough" type="range" min={BREAKTHROUGH_TRANSMISSION_RANGE[0] * 100} max={BREAKTHROUGH_TRANSMISSION_RANGE[1] * 100} step="5" value={breakthroughTransmission} onChange={(event) => setBreakthroughTransmission(Number(event.target.value))} />
          <div className="range-labels"><span>10% · menor</span><span>100% · conservador</span></div>
        </div>
        <button type="button" className="reset-button" onClick={() => { setUptake(0); setR0(14); setBreakthroughTransmission(35); }}>Restaurar dados-base</button>
      </div>

      <div className="results" aria-live="polite">
        <div className="result-topline"><span>Resultado do cenário</span><span className="live-dot">interativo</span></div>
        <div className="big-result">
          <span>Imunidade efetiva estimada</span>
          <strong>{pct(result.immunity)}%</strong>
          <div className="immunity-track" aria-hidden="true"><span style={{ width: `${result.immunity}%` }} /></div>
        </div>
        <div className="result-grid">
          <div><span>Risco efetivo</span><strong>{pct(result.susceptible)}%</strong></div>
          <div><span>Re teórico</span><strong>{pct(result.re, 2)}</strong></div>
          <div><span>Limiar teórico</span><strong>{pct(result.threshold)}%</strong></div>
        </div>
        <div className={`re-reading ${result.re < 1 ? "below" : "above"}`}>
          <span className="re-status" aria-hidden="true" />
          <p>{result.re < 1 ? "Neste cenário simplificado, Re fica abaixo de 1." : "Neste cenário simplificado, Re fica acima de 1."} <strong>Isso não prevê a trajetória real do surto.</strong></p>
        </div>
      </div>

      <div className="formula-card">
        <div className="formula-title"><span>A fórmula aberta por histórico de doses</span><a href="https://www.cdc.gov/measles/hcp/clinical-overview/questions.html" target="_blank" rel="noreferrer">Efetividade: CDC ↗</a></div>
        <div className="dose-formula-grid">
          <span><b>{pct(BASE_DOSE_GROUPS[0] * 100, 2)}%</b><small>sem dose · risco 100%</small></span>
          <span><b>{pct(BASE_DOSE_GROUPS[1] * 100, 2)}%</b><small>uma dose · risco {pct((1 - ONE_DOSE_EFFECTIVENESS) * 100, 0)}%</small></span>
          <span><b>{pct(BASE_DOSE_GROUPS[2] * 100, 2)}%</b><small>duas+ · risco {pct((1 - TWO_DOSE_EFFECTIVENESS) * 100, 0)}%</small></span>
          <span className="formula-answer"><b>+{pct(result.newImmunity, 2)} pp</b><small>proteção efetiva nova</small></span>
        </div>
        <p>Após a campanha: 0 dose → 1 dose; 1 dose → 2 doses; 2+ permanece em 97% por falta de uma estimativa publicada para ganho adicional. Re combina risco de infecção de 100% / 7% / 3% e transmissão pós-vacina de {pct(breakthroughTransmission, 0)}% = <strong>{pct(result.re, 2)}</strong>.</p>
      </div>
    </div>
  );
}

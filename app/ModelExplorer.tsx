"use client";

import { useMemo, useState } from "react";

function pct(value: number, digits = 1) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function ModelExplorer() {
  const [uptake, setUptake] = useState(0);
  const [r0, setR0] = useState(14);

  const result = useMemo(() => {
    const baselineImmunity = 87.8;
    const susceptibleBeforeCampaign = 100 - baselineImmunity;
    const newImmunity = susceptibleBeforeCampaign * (uptake / 100) * 0.95;
    const immunity = baselineImmunity + newImmunity;
    const susceptible = 100 - immunity;
    const re = r0 * (susceptible / 100);
    const threshold = (1 - 1 / r0) * 100;
    return { baselineImmunity, newImmunity, immunity, susceptible, re, threshold };
  }, [uptake, r0]);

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
        <button type="button" className="reset-button" onClick={() => { setUptake(0); setR0(14); }}>Restaurar dados-base</button>
      </div>

      <div className="results" aria-live="polite">
        <div className="result-topline"><span>Resultado do cenário</span><span className="live-dot">interativo</span></div>
        <div className="big-result">
          <span>Imunidade efetiva estimada</span>
          <strong>{pct(result.immunity)}%</strong>
          <div className="immunity-track" aria-hidden="true"><span style={{ width: `${result.immunity}%` }} /></div>
        </div>
        <div className="result-grid">
          <div><span>Suscetíveis</span><strong>{pct(result.susceptible)}%</strong></div>
          <div><span>Re teórico</span><strong>{pct(result.re, 2)}</strong></div>
          <div><span>Limiar teórico</span><strong>{pct(result.threshold)}%</strong></div>
        </div>
        <div className={`re-reading ${result.re < 1 ? "below" : "above"}`}>
          <span className="re-status" aria-hidden="true" />
          <p>{result.re < 1 ? "Neste cenário simplificado, Re fica abaixo de 1." : "Neste cenário simplificado, Re fica acima de 1."} <strong>Isso não prevê a trajetória real do surto.</strong></p>
        </div>
      </div>

      <div className="formula-card">
        <div className="formula-title"><span>A fórmula aberta</span><a href="https://www.cdc.gov/measles/hcp/vaccine-considerations/index.html" target="_blank" rel="noreferrer">Efetividade: CDC ↗</a></div>
        <div className="formula-line">
          <span><b>12,2%</b><small>suscetíveis iniciais</small></span>
          <i>×</i><span><b>{pct(uptake, 0)}%</b><small>tomam a dose nova</small></span>
          <i>×</i><span><b>95%</b><small>hipótese de efetividade</small></span>
          <i>=</i><span className="formula-answer"><b>+{pct(result.newImmunity, 2)} pp</b><small>imunidade nova</small></span>
        </div>
        <p>Depois: imunidade total = 87,8% + {pct(result.newImmunity, 2)} pp; Re = R₀ × fração suscetível = {pct(r0, 1)} × {pct(result.susceptible / 100, 3)} = <strong>{pct(result.re, 2)}</strong>.</p>
      </div>
    </div>
  );
}

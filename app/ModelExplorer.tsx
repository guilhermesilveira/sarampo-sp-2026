"use client";

import { useMemo, useState } from "react";

function pct(value: number, digits = 1) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function ModelExplorer() {
  const [d1, setD1] = useState(90.79);
  const [d2, setD2] = useState(83.63);
  const [r0, setR0] = useState(14);

  const result = useMemo(() => {
    const effectiveD2 = Math.min(d2, d1);
    const twoDose = (effectiveD2 / 100) * 0.97;
    const oneDoseOnly = (Math.max(d1 - effectiveD2, 0) / 100) * 0.93;
    const immunity = (twoDose + oneDoseOnly) * 100;
    const susceptible = 100 - immunity;
    const re = r0 * (susceptible / 100);
    const threshold = (1 - 1 / r0) * 100;
    return { twoDose, oneDoseOnly, immunity, susceptible, re, threshold };
  }, [d1, d2, r0]);

  return (
    <div className="explorer">
      <div className="controls">
        <div className="control-group">
          <label htmlFor="d1"><span>Cobertura com 1ª dose</span><strong>{pct(d1, 2)}%</strong></label>
          <input id="d1" type="range" min="70" max="100" step="0.01" value={d1} onChange={(event) => { const value = Number(event.target.value); setD1(value); setD2((current) => Math.min(current, value)); }} />
          <div className="range-labels"><span>70%</span><span>100%</span></div>
        </div>
        <div className="control-group">
          <label htmlFor="d2"><span>Cobertura com 2ª dose</span><strong>{pct(d2, 2)}%</strong></label>
          <input id="d2" type="range" min="60" max={d1} step="0.01" value={Math.min(d2, d1)} onChange={(event) => setD2(Number(event.target.value))} />
          <div className="range-labels"><span>60%</span><span>{pct(d1, 0)}%</span></div>
        </div>
        <div className="control-group">
          <label htmlFor="r0"><span>R₀ assumido</span><strong>{pct(r0, 1)}</strong></label>
          <input id="r0" type="range" min="12" max="18" step="0.1" value={r0} onChange={(event) => setR0(Number(event.target.value))} />
          <div className="range-labels"><span>12</span><span>18</span></div>
        </div>
        <button type="button" className="reset-button" onClick={() => { setD1(90.79); setD2(83.63); setR0(14); }}>Restaurar dados-base</button>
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
          <span><b>{pct(Math.min(d2, d1), 2)}%</b><small>duas doses</small></span>
          <i>×</i><span><b>97%</b><small>efetividade</small></span>
          <i>+</i><span><b>{pct(Math.max(d1 - Math.min(d2, d1), 0), 2)}%</b><small>só uma dose</small></span>
          <i>×</i><span><b>93%</b><small>efetividade</small></span>
          <i>=</i><span className="formula-answer"><b>{pct(result.immunity)}%</b><small>imunidade efetiva</small></span>
        </div>
        <p>Depois: Re = R₀ × fração suscetível = {pct(r0, 1)} × {pct(result.susceptible / 100, 3)} = <strong>{pct(result.re, 2)}</strong>.</p>
      </div>
    </div>
  );
}

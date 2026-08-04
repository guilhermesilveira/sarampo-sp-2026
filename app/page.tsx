import type { Metadata } from "next";
import { ModelExplorer } from "./ModelExplorer";
import { SpreadHero } from "./SpreadHero";

export const metadata: Metadata = {
  title: "Imunidade em números — Sarampo em três municípios de SP",
  description:
    "Dados oficiais e cálculos transparentes para explorar a campanha contra o sarampo em São Paulo, Guarulhos e São Bernardo do Campo.",
};

const sources = [
  {
    agency: "Ministério da Saúde",
    date: "28 jul 2026",
    title: "Ampliação da vacinação em São Paulo, Guarulhos e São Bernardo",
    note: "Casos, cadeia ativa, cobertura municipal, doses distribuídas e aplicadas.",
    href: "https://www.gov.br/saude/pt-br/assuntos/noticias-ms/2026/julho/ministerio-da-saude-amplia-recomendacao-de-vacinacao-contra-o-sarampo-em-tres-municipios-de-sao-paulo",
  },
  {
    agency: "Prefeitura de São Paulo",
    date: "19 mai 2026",
    title: "Cobertura vacinal 2025 — boletim consolidado",
    note: "Série municipal final; usa processamento e metodologia próprios.",
    href: "https://prefeitura.sp.gov.br/documents/d/saude/cobertura-vacinal-2025-completo-pdf",
  },
  {
    agency: "Ministério da Saúde",
    date: "base contínua",
    title: "Situação epidemiológica do sarampo",
    note: "Histórico nacional e arquivos de casos confirmados por unidade federativa.",
    href: "https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/sarampo/situacao-epidemiologica/situacao-epidemiologica-do-sarampo/",
  },
  {
    agency: "SES-SP / CVE",
    date: "base contínua",
    title: "Alertas e boletins de sarampo",
    note: "Página oficial dos boletins epidemiológicos do Estado de São Paulo.",
    href: "https://www.saude.sp.gov.br/cve-centro-de-vigilancia-epidemiologica-prof.-alexandre-vranjac/areas-de-vigilancia/doencas-de-transmissao-respiratoria/agravos/rubeola-sarampo-e-sindrome-da-rubeola-congenita/sarampo-alerta-boletins",
  },
  {
    agency: "OPAS / OMS",
    date: "17 jul 2026",
    title: "Surto multinacional nas Américas",
    note: "Relatórios regionais, alertas epidemiológicos e painel de acompanhamento.",
    href: "https://www.paho.org/en/measles-multi-country-outbreak-2026",
  },
  {
    agency: "CDC",
    date: "3 mar 2026",
    title: "Efetividade da vacina contra o sarampo",
    note: "Referência usada no modelo: 93% com uma dose e 97% com duas.",
    href: "https://www.cdc.gov/measles/hcp/vaccine-considerations/index.html",
  },
  {
    agency: "IBGE",
    date: "malha oficial",
    title: "Malhas de São Paulo, Guarulhos e São Bernardo",
    note: "Três geometrias municipais usadas apenas para desenhar o mapa; não contêm projeção epidemiológica.",
    href: "https://servicodados.ibge.gov.br/api/docs/malhas?versao=3",
  },
  {
    agency: "IBGE",
    date: "estimativa 2025",
    title: "População combinada dos três municípios: 14.095.215",
    note: "São Paulo 11.904.961; Guarulhos 1.349.100; São Bernardo 841.154. É o denominador do modelo.",
    href: "https://servicodados.ibge.gov.br/api/v3/agregados/6579/periodos/2025/variaveis/9324?localidades=N6%5B3550308,3518800,3548708%5D",
  },
];

function ExternalArrow() {
  return <span aria-hidden="true">↗</span>;
}

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#inicio" aria-label="Imunidade em números — início">
          <span className="brand-mark" aria-hidden="true">i</span>
          <span>imunidade<br />em números</span>
        </a>
        <nav aria-label="Navegação principal">
          <a href="#inicio">Mapa</a>
          <a href="#calculo">O cálculo</a>
          <a href="#fontes">Fontes</a>
          <a href="#metodo">Método</a>
        </nav>
      </header>

      <SpreadHero />

      <section className="snapshot section-shell" aria-labelledby="snapshot-title">
        <div className="section-kicker">02 · A fotografia dos dados</div>
        <div className="section-heading-row">
          <h2 id="snapshot-title">O que era público<br />na data de corte</h2>
          <p>O número muda com a investigação. Por isso, cada dado abaixo informa a data e abre a publicação de origem.</p>
        </div>

        <div className="metric-grid">
          <article className="metric-card metric-dark">
            <span className="metric-label">Base informada em 4/8</span>
            <strong>16</strong>
            <p>casos confirmados no estado de São Paulo</p>
            <div className="metric-foot">13 capital · 2 SBC · 1 Guarulhos</div>
          </article>
          <article className="metric-card">
            <span className="metric-label">Publicação oficial de 28/7</span>
            <strong>14</strong>
            <p>casos confirmados no Brasil naquele retrato</p>
            <a href={sources[0].href} target="_blank" rel="noreferrer">Abrir fonte oficial <ExternalArrow /></a>
          </article>
          <article className="metric-card">
            <span className="metric-label">Cadeia ativa em 28/7</span>
            <strong>11</strong>
            <p>casos; três anteriores já estavam encerrados</p>
            <a href={sources[0].href} target="_blank" rel="noreferrer">Ministério da Saúde <ExternalArrow /></a>
          </article>
        </div>

        <div className="data-caution">
          <strong>Por que aparecem 14 e 16?</strong>
          <p>São retratos de datas diferentes. A nota oficial de 28/7 registra 14 casos no Brasil; o documento-base informa 16 em São Paulo em 4/8. Enquanto a atualização oficial correspondente não está vinculada, o site mantém os dois números — sem fingir que são a mesma medição.</p>
        </div>
      </section>

      <section className="calculation-section" id="calculo">
        <div className="section-shell">
          <div className="section-kicker light">03 · Do dado ao cálculo</div>
          <div className="section-heading-row light-heading">
            <h2>Uma conta que<br />você pode refazer.</h2>
            <p>O modelo transforma cobertura em imunidade estimada e, depois, em potencial de transmissão. Mude qualquer premissa e veja o resultado responder.</p>
          </div>
          <ModelExplorer />
        </div>
      </section>

      <section className="campaign section-shell" aria-labelledby="campaign-title">
        <div className="section-kicker">04 · Por que cada dose importa</div>
        <div className="section-heading-row">
          <h2 id="campaign-title">Cobertura média<br />não conta tudo.</h2>
          <p>Uma média municipal pode esconder bairros, escolas e redes de contato com cobertura bem menor. É nesses agrupamentos que a transmissão encontra espaço.</p>
        </div>

        <div className="impact-layout">
          <div className="impact-copy">
            <h3>O efeito calculado de uma campanha ampla</h3>
            <p>Se 12,2% do público ainda for suscetível e cada dose tiver 95% de chance de imunizar quem é suscetível, uma dose aplicada aleatoriamente gera, em média, <strong>0,116 novo imune</strong>.</p>
            <div className="formula-strip">
              <span>12,2%</span><i>×</i><span>95%</span><i>=</i><strong>11,6%</strong>
            </div>
            <p className="fineprint">É uma hipótese simplificada de distribuição aleatória — não uma medição de campanha.</p>
          </div>
          <div className="dose-bars" aria-label="Estimativa de novos imunes por doses aplicadas">
            {[
              ["400 mil doses", "46 mil", 40],
              ["700 mil doses", "80 mil", 70],
              ["1 milhão de doses", "116 mil", 100],
            ].map(([label, value, width]) => (
              <div className="dose-row" key={label as string}>
                <div className="dose-row-label"><span>{label}</span><strong>{value} novos imunes</strong></div>
                <div className="bar-track"><span style={{ width: `${width}%` }} /></div>
              </div>
            ))}
          </div>
        </div>

        <div className="meaning-grid">
          <article>
            <span>01</span>
            <h3>Menos pessoas suscetíveis</h3>
            <p>Quanto maior a imunidade efetiva, menor a fração de pessoas que pode sustentar novas transmissões.</p>
          </article>
          <article>
            <span>02</span>
            <h3>Menos bolsões densos</h3>
            <p>Mesmo uma mudança pequena na média pode quebrar cadeias dentro de grupos locais muito conectados.</p>
          </article>
          <article>
            <span>03</span>
            <h3>Mais proteção coletiva</h3>
            <p>Alta cobertura reduz o caminho disponível para o vírus, inclusive ao redor de quem não pode ser vacinado.</p>
          </article>
        </div>
      </section>

      <section className="sources-section" id="fontes">
        <div className="section-shell">
          <div className="section-kicker">05 · Fontes abertas</div>
          <div className="section-heading-row">
            <h2>Não confie no site.<br /><em>Confira a fonte.</em></h2>
            <p>Cada link leva à publicação que sustenta os dados ou parâmetros. As páginas oficiais continuam sendo a referência para qualquer atualização.</p>
          </div>

          <div className="source-list">
            {sources.map((source, index) => (
              <a href={source.href} target="_blank" rel="noreferrer" className="source-row" key={source.href}>
                <span className="source-number">{String(index + 1).padStart(2, "0")}</span>
                <div className="source-main">
                  <span>{source.agency} · {source.date}</span>
                  <strong>{source.title}</strong>
                  <p>{source.note}</p>
                </div>
                <span className="source-arrow"><ExternalArrow /></span>
              </a>
            ))}
          </div>

          <div className="coverage-discrepancy">
            <div>
              <span className="pill">Dado em revisão</span>
              <h3>Duas séries oficiais, dois retratos de cobertura</h3>
            </div>
            <p>A nota federal de 28/7 informa 90,79% para D1 e 83,63% para D2 na capital. O boletim municipal consolidado de 2025 informa 92,09% e 91,88%. O simulador parte da primeira série para reproduzir o documento-base. A diferença de fonte, processamento e data precisa ser investigada antes de qualquer uso epidemiológico mais forte.</p>
          </div>
        </div>
      </section>

      <section className="method section-shell" id="metodo">
        <div className="section-kicker">06 · Método e limites</div>
        <div className="section-heading-row">
          <h2>O que esta conta<br />consegue — e não consegue.</h2>
          <p>Transparência não torna um modelo perfeito. Torna possível saber onde ele pode falhar.</p>
        </div>

        <div className="map-method">
          <div>
            <span>1</span>
            <strong>Da nova dose à imunidade</strong>
            <p>O cálculo começa em 12,2% suscetíveis. A adesão escolhida entra uniformemente nos primeiros 90 dias: ⅓ por mês.</p>
          </div>
          <div>
            <span>2</span>
            <strong>Da imunidade aos 12 meses</strong>
            <p>Um SIR diário parte de 16 infecções, R₀ 14 e intervalo de 14 dias, sobre 14.095.215 habitantes.</p>
          </div>
          <div>
            <span>3</span>
            <strong>Dos casos às manchas</strong>
            <p>A porcentagem acumulada em 365 dias ativa pontos aleatórios novos a cada mudança do slider.</p>
          </div>
        </div>

        <p className="map-method-note">Hipóteses do gráfico: a adesão selecionada é distribuída uniformemente em 3 meses — ⅓ no primeiro, ⅓ no segundo e ⅓ no terceiro — e os pontos mudam de posição a cada movimento do slider. Esta é uma projeção teórica de mistura homogênea: não inclui bairros, bloqueio vacinal, extinção estocástica nem mudanças de comportamento.</p>

        <div className="method-grid">
          <article>
            <span className="method-tag">O modelo faz</span>
            <ul>
              <li>Aplica a participação escolhida na campanha ao longo dos primeiros 90 dias.</li>
              <li>Estima a fração suscetível e um Re teórico para o grupo modelado.</li>
              <li>Projeta infecções acumuladas em 365 dias com um SIR homogêneo.</li>
              <li>Converte a porcentagem prevista em uma nova distribuição aleatória de manchas a cada valor do slider.</li>
              <li>Permite testar premissas sem esconder a fórmula.</li>
            </ul>
          </article>
          <article>
            <span className="method-tag warning">O modelo não faz</span>
            <ul>
              <li>Não prevê quantos casos ocorrerão nem atribui probabilidades clínicas.</li>
              <li>As manchas vermelhas não representam municípios ou trajetórias reais.</li>
              <li>Não representa redes reais de contato, bairros ou resposta de bloqueio.</li>
              <li>Não substitui investigação epidemiológica nem orientação profissional.</li>
            </ul>
          </article>
        </div>

        <div className="official-guidance">
          <div>
            <span>Para decisões sobre a sua saúde</span>
            <h3>Use a orientação oficial, não o simulador.</h3>
          </div>
          <p>Consulte sua caderneta, uma unidade de saúde ou um profissional habilitado. Informações sobre públicos, calendário e locais de vacinação estão nos canais oficiais.</p>
          <a className="button primary" href="https://prefeitura.sp.gov.br/web/saude/w/vacina%C3%A7%C3%A3o-contra-o-sarampo" target="_blank" rel="noreferrer">Abrir orientação da Prefeitura <ExternalArrow /></a>
        </div>
      </section>

      <footer>
        <div className="brand footer-brand">
          <span className="brand-mark" aria-hidden="true">i</span>
          <span>imunidade<br />em números</span>
        </div>
        <p>Projeto independente · Dados públicos · Cálculos reproduzíveis<br />Última revisão: 4 de agosto de 2026</p>
        <div className="footer-actions">
          <a className="button secondary footer-contact" href="mailto:matesia@matesia.com.br">Contato · matesia@matesia.com.br</a>
          <a className="footer-top" href="#inicio">Voltar ao topo ↑</a>
        </div>
      </footer>
    </main>
  );
}

import type { Metadata } from "next";
import { ModelExplorer } from "./ModelExplorer";
import { ShareGifs } from "./ShareGifs";
import { SpreadHero } from "./SpreadHero";
import { EXPECTED_NEW_PROTECTION_PER_RANDOM_DOSE } from "./measles-model";

export const metadata: Metadata = {
  title: "Imunidade em números — Sarampo em três municípios de SP",
  description:
    "Dados oficiais e cálculos transparentes para explorar a campanha contra o sarampo em São Paulo, Guarulhos e São Bernardo do Campo.",
};

const sources = [
  {
    agency: "Ministério da Saúde",
    date: "28 jul · atualizada 30 jul 2026",
    title: "Ampliação da vacinação em São Paulo, Guarulhos e São Bernardo",
    note: "17 casos no Brasil naquele corte; 14 permaneciam em acompanhamento em São Paulo.",
    href: "https://www.gov.br/saude/pt-br/assuntos/noticias-ms/2026/julho/ministerio-da-saude-amplia-recomendacao-de-vacinacao-contra-o-sarampo-em-tres-municipios-de-sao-paulo",
  },
  {
    agency: "UOL · dados da SES-SP",
    date: "7 ago 2026 · atualizada 12h31",
    title: "Estado de São Paulo chega a 23 casos confirmados",
    note: "Balanço atribuído à Secretaria Estadual: dois casos importados, 21 relacionados à importação e 16 pessoas sem vacinação completa.",
    href: "https://noticias.uol.com.br/saude/ultimas-noticias/redacao/2026/08/07/sp-confirma-23-casos-de-sarampo-e-amplia-vacinacao-em-3-cidades.ghtm",
  },
  {
    agency: "Prefeitura de São Paulo · COVISA",
    date: "dados provisórios de 3 ago 2026",
    title: "Série histórica municipal de casos e óbitos",
    note: "Confirma 13 casos e nenhum óbito entre residentes da capital em 2026.",
    href: "https://prefeitura.sp.gov.br/web/saude/w/vigilancia_em_saude/boletim_covisa/244604",
  },
  {
    agency: "Ministério da Saúde",
    date: "painel consultado em 6 ago 2026",
    title: "Painel epidemiológico de doenças exantemáticas",
    note: "Acompanha notificações, não confirmações. Na consulta, a série de 2026 exibia dados somente até a semana epidemiológica 24.",
    href: "https://www.gov.br/saude/pt-br/composicao/svsa/cnie/painel-exantematicas",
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
    date: "base contínua · consultada 11 ago 2026",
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
    date: "base clínica atual",
    title: "Efetividade da vacina contra o sarampo",
    note: "Referência usada no modelo: 93% com uma dose, 97% com duas e benefício residual em casos pós-vacina.",
    href: "https://www.cdc.gov/measles/hcp/clinical-overview/questions.html",
  },
  {
    agency: "CDC · Emerging Infectious Diseases",
    date: "set 2024",
    title: "Transmissão após falha vacinal secundária",
    note: "Revisão de 14 estudos. Sustenta o cenário central de transmissão residual; não determina um valor universal.",
    href: "https://wwwnc.cdc.gov/eid/article/30/9/24-0150_article",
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

function protectedPeople(doses: number) {
  return Math.round(doses * EXPECTED_NEW_PROTECTION_PER_RANDOM_DOSE).toLocaleString("pt-BR");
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
          <a href="#compartilhar">GIFs</a>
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
            <span className="metric-label">Base informada em 7/8</span>
            <strong>23</strong>
            <p>casos confirmados no estado de São Paulo</p>
            <div className="metric-foot">2 importados · 21 relacionados à importação</div>
            <a href={sources[1].href} target="_blank" rel="noreferrer">Balanço atribuído à SES-SP <ExternalArrow /></a>
          </article>
          <article className="metric-card">
            <span className="metric-label">Nota atualizada em 30/7</span>
            <strong>17</strong>
            <p>casos confirmados no Brasil naquele retrato</p>
            <a href={sources[0].href} target="_blank" rel="noreferrer">Abrir fonte oficial <ExternalArrow /></a>
          </article>
          <article className="metric-card">
            <span className="metric-label">Base municipal de 3/8</span>
            <strong>13</strong>
            <p>casos confirmados entre residentes da capital; nenhum óbito</p>
            <a href={sources[2].href} target="_blank" rel="noreferrer">Abrir série oficial da COVISA <ExternalArrow /></a>
          </article>
        </div>

        <div className="data-caution">
          <strong>Por que aparecem 23, 17 e 13?</strong>
          <p>São territórios e datas de corte diferentes. A nota do Ministério, atualizada em 30/7, registra 17 casos acumulados no Brasil naquele retrato e 14 em acompanhamento em São Paulo. O balanço estadual mais recente informa 23 casos confirmados em São Paulo em 7/8; a série municipal ainda registra 13 residentes da capital no corte de 3/8. Na revisão de 11/8, não foi localizada confirmação posterior aos 23 casos nem publicação nacional posterior que consolide o total do Brasil. Por isso, não misturamos cortes nem inferimos um novo total nacional.</p>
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
            <p>A média ponderada dos três municípios funciona como aproximação: 9,13% sem dose, 7,21% com uma e 83,66% com duas ou mais. Uma dose distribuída aleatoriamente gera, em média, <strong>0,0878 nova proteção efetiva</strong>.</p>
            <div className="formula-strip">
              <span>9,13% × 93%</span><i>+</i><span>7,21% × 4%</span><i>=</i><strong>8,78 pp</strong>
            </div>
            <p className="fineprint">Ganho quando 100% participa. Quem já tem duas doses permanece em 97% no cenário central; não foi inventado ganho de terceira dose.</p>
          </div>
          <div className="dose-bars" aria-label="Estimativa de novas proteções efetivas por doses aplicadas">
            {[
              ["400 mil doses", protectedPeople(400_000), 40],
              ["700 mil doses", protectedPeople(700_000), 70],
              ["1 milhão de doses", protectedPeople(1_000_000), 100],
            ].map(([label, value, width]) => (
              <div className="dose-row" key={label as string}>
                <div className="dose-row-label"><span>{label}</span><strong>{value} novas proteções efetivas</strong></div>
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

      <ShareGifs />

      <section className="sources-section" id="fontes">
        <div className="section-shell">
          <div className="section-kicker">06 · Fontes abertas</div>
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
            <p>A nota federal de 28/7 informa D1/D2 para os três municípios; ponderadas pelas populações, resultam em 90,87% e 83,66%. O boletim municipal consolidado da capital informa 92,09% e 91,88%. O simulador usa a série federal como aproximação para todo o público de 6 meses a 59 anos — uma extrapolação explícita, não uma medição etária completa.</p>
          </div>
        </div>
      </section>

      <section className="method section-shell" id="metodo">
        <div className="section-kicker">07 · Método e limites</div>
        <div className="section-heading-row">
          <h2>O que esta conta<br />consegue — e não consegue.</h2>
          <p>Transparência não torna um modelo perfeito. Torna possível saber onde ele pode falhar.</p>
        </div>

        <div className="map-method">
          <div>
            <span>1</span>
            <strong>Da nova dose à imunidade</strong>
            <p>A campanha move 0 → 1 dose e 1 → 2 doses ao longo de 90 dias. A proteção começa 14 dias depois.</p>
          </div>
          <div>
            <span>2</span>
            <strong>Da imunidade aos 12 meses</strong>
            <p>Um SIR por histórico de doses usa risco de 100%, 7% e 3%; caso pós-vacina transmite 35% no cenário central.</p>
          </div>
          <div>
            <span>3</span>
            <strong>Dos casos às manchas</strong>
            <p>A porcentagem acumulada em 365 dias ativa pontos aleatórios novos a cada mudança do slider.</p>
          </div>
        </div>

        <p className="map-method-note">Hipóteses do gráfico: adesão uniforme em 3 meses; efeito após 14 dias; mistura homogênea; R₀ 14; geração de 14 dias; 23 infecções iniciais tratadas com transmissão plena porque não foi publicado o histórico individual completo; pontos redistribuídos a cada movimento do slider.</p>

        <div className="assumption-grid" aria-label="Premissas numéricas do modelo">
          <article>
            <span>Histórico inicial · aproximação</span>
            <strong>9,13% · 7,21% · 83,66%</strong>
            <p>Sem dose, uma dose e duas ou mais. Calculado pela cobertura federal de cada município ponderada pela população.</p>
          </article>
          <article>
            <span>Proteção contra infecção</span>
            <strong>0% · 93% · 97%</strong>
            <p>O risco relativo restante é 100%, 7% e 3%. As eficácias vêm do CDC.</p>
          </article>
          <article>
            <span>Transmissão pós-vacina</span>
            <strong>35% central · 10%–100%</strong>
            <p>É hipótese de sensibilidade baseada em evidência de proteção residual; não é uma constante clínica universal.</p>
          </article>
          <article>
            <span>Dose adicional após duas</span>
            <strong>0 pp no cenário central</strong>
            <p>A campanha é indiscriminada, mas o modelo não atribui benefício extra sem estimativa populacional publicada.</p>
          </article>
        </div>

        <div className="failure-note">
          <strong>Como o modelo trata a falha vacinal?</strong>
          <p>Falha primária significa ausência de resposta e pode transmitir como uma pessoa não vacinada; falha secundária preserva alguma imunidade, costuma ter menor carga viral e menor transmissão. Sem a proporção local entre esses grupos, os 35% funcionam como média central assumida. No explorador, 100% representa o limite conservador sem proteção residual e 10% representa o limite de transmissão muito reduzida.</p>
        </div>

        <div className="method-grid">
          <article>
            <span className="method-tag">O modelo faz</span>
            <ul>
              <li>Aplica a participação escolhida na campanha ao longo dos primeiros 90 dias.</li>
              <li>Separa 0, 1 e 2+ doses e aplica 14 dias de espera até a proteção.</li>
              <li>Reduz a transmissão dos casos pós-vacina no cenário central.</li>
              <li>Projeta infecções acumuladas em 365 dias com um SIR multigrupo homogêneo.</li>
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
              <li>Não conhece o histórico vacinal individual completo dos 23 casos iniciais.</li>
              <li>Não mede ganho de uma dose adicional em quem já recebeu duas.</li>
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
        <p>Projeto independente · Dados públicos · Cálculos reproduzíveis<br />Última revisão: 11 de agosto de 2026</p>
        <div className="footer-actions">
          <a className="button secondary footer-contact" href="mailto:contato@matesia.com.br">Contato · contato@matesia.com.br</a>
          <a className="footer-top" href="#inicio">Voltar ao topo ↑</a>
        </div>
      </footer>
    </main>
  );
}

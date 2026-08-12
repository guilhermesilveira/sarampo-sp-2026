import Image from "next/image";
import { SHARE_CAPTIONS } from "./share-copy";

const shareAssets = [
  {
    slug: "impacto-direto",
    number: "01",
    name: "Impacto direto",
    description: "Tipografia editorial, números grandes e passagem do vermelho para o verde.",
    format: "gif",
  },
  {
    slug: "mapa-vivo",
    number: "02",
    name: "Mapa vivo",
    description: "A área vermelha acompanha a proporção infectada e culmina na diferença entre os cenários.",
    format: "gif",
  },
  {
    slug: "lado-a-lado",
    number: "03",
    name: "Lado a lado",
    description: "Comparação direta entre 0% e 50%, feita para ser entendida sem som.",
    format: "gif",
  },
  {
    slug: "cem-pessoas",
    number: "04",
    name: "100 pessoas",
    description: "Verde e vermelho, com legenda explícita, separam infecção de participação em cada quadro.",
    format: "gif",
  },
  {
    slug: "ia-nao-e-chat",
    number: "05",
    name: "IA não é chat",
    description: "Lâmina-manifesto que abre a virada para o processo criativo.",
    format: "png",
  },
  {
    slug: "criando-com-ia",
    number: "06",
    name: "Criando com IA",
    description: "Segunda lâmina da série: Sarampo 2026 em destaque e IA para investigar, modelar e comunicar.",
    format: "png",
  },
];

export function ShareGifs() {
  return (
    <section className="share-section" id="compartilhar" aria-labelledby="share-title">
      <div className="section-shell">
        <div className="section-kicker light">05 · Para compartilhar</div>
        <div className="section-heading-row light-heading">
          <h2 id="share-title">Escolha o ritmo.<br /><em>Leve a conta.</em></h2>
          <p>Quatro carrosséis e duas lâminas sobre criação com IA. Todos são quadrados, usam os mesmos números do simulador e levam o endereço das fontes na própria imagem.</p>
        </div>

        <div className="share-grid">
          {shareAssets.map((asset) => (
            <article className="share-card" key={asset.slug}>
              <div className="share-preview">
                <Image
                  src={`/share/${asset.slug}.${asset.format}`}
                  alt={`${asset.format === "gif" ? "Prévia animada" : "Imagem"}: ${asset.name}`}
                  width="720"
                  height="720"
                  loading="lazy"
                  unoptimized
                />
              </div>
              <div className="share-card-copy">
                <span>{asset.number}</span>
                <div>
                  <h3>{asset.name}</h3>
                  <p>{asset.description}</p>
                </div>
              </div>
              <div className="share-actions">
                <a className="share-download" href={`/share/${asset.slug}.${asset.format}`} download={`${asset.slug}-sarampo.${asset.format}`}>
                  Baixar {asset.format.toUpperCase()} <span aria-hidden="true">↓</span>
                </a>
                <a className="share-source" href="#inicio">Abrir o modelo <span aria-hidden="true">↗</span></a>
              </div>
            </article>
          ))}
        </div>

        <p className="share-note">Cada carrossel agora abre com “IA não é chat” e “Criando com IA · Sarampo 2026”; depois vêm os cinco quadros do estudo. Os resultados são cenários de 12 meses do modelo SIR homogêneo para a população combinada de São Paulo, Guarulhos e São Bernardo do Campo. Eles não são previsão oficial nem orientação médica.</p>

        <div className="caption-heading">
          <span>Legendas prontas</span>
          <h3>Um texto para cada carrossel.</h3>
          <p>As quatro versões partem da mesma ideia — IA como criação — e desenvolvem um ângulo próprio para cada visualização.</p>
        </div>
        <div className="caption-grid">
          {SHARE_CAPTIONS.map((caption, index) => (
            <details className="caption-card" key={caption.slug}>
              <summary>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{caption.name}</strong>
                <i aria-hidden="true">+</i>
              </summary>
              <div className="caption-copy">{caption.text}</div>
              <a href={`/share/legendas/${caption.slug}.txt`} download={`${caption.slug}-legenda.txt`}>
                Baixar legenda <span aria-hidden="true">↓</span>
              </a>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

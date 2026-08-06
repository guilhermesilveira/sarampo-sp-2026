import Image from "next/image";

const gifs = [
  {
    slug: "impacto-direto",
    number: "01",
    name: "Impacto direto",
    description: "Tipografia editorial, números grandes e passagem do vermelho para o verde.",
  },
  {
    slug: "mapa-vivo",
    number: "02",
    name: "Mapa vivo",
    description: "A área vermelha acompanha a proporção infectada e culmina na diferença entre os cenários.",
  },
  {
    slug: "lado-a-lado",
    number: "03",
    name: "Lado a lado",
    description: "Comparação direta entre 0% e 50%, feita para ser entendida sem som.",
  },
  {
    slug: "cem-pessoas",
    number: "04",
    name: "100 pessoas",
    description: "Verde e vermelho, com legenda explícita, separam infecção de participação em cada quadro.",
  },
];

export function ShareGifs() {
  return (
    <section className="share-section" id="compartilhar" aria-labelledby="share-title">
      <div className="section-shell">
        <div className="section-kicker light">05 · Para compartilhar</div>
        <div className="section-heading-row light-heading">
          <h2 id="share-title">Escolha o ritmo.<br /><em>Leve a conta.</em></h2>
          <p>Quatro GIFs quadrados, sem áudio e prontos para WhatsApp. Todos usam os mesmos números do simulador e mantêm a ressalva do modelo visível.</p>
        </div>

        <div className="share-grid">
          {gifs.map((gif) => (
            <article className="share-card" key={gif.slug}>
              <div className="share-preview">
                <Image
                  src={`/share/${gif.slug}.gif`}
                  alt={`Prévia animada: ${gif.name}`}
                  width="720"
                  height="720"
                  loading="lazy"
                  unoptimized
                />
              </div>
              <div className="share-card-copy">
                <span>{gif.number}</span>
                <div>
                  <h3>{gif.name}</h3>
                  <p>{gif.description}</p>
                </div>
              </div>
              <div className="share-actions">
                <a className="share-download" href={`/share/${gif.slug}.gif`} download={`${gif.slug}-sarampo.gif`}>
                  Baixar GIF <span aria-hidden="true">↓</span>
                </a>
                <a className="share-source" href="#inicio">Abrir o modelo <span aria-hidden="true">↗</span></a>
              </div>
            </article>
          ))}
        </div>

        <p className="share-note">Os resultados são cenários de 12 meses do modelo SIR homogêneo para a população combinada de São Paulo, Guarulhos e São Bernardo do Campo. Eles não são previsão oficial nem orientação médica.</p>
      </div>
    </section>
  );
}

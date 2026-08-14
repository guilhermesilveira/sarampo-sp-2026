import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the campaign projection without a login wall", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Imunidade em números — Sarampo em três municípios de SP<\/title>/i);
  assert.match(html, /Projeção de 12 meses · 3 municípios/);
  assert.match(html, /São Paulo, Guarulhos e São Bernardo do Campo/);
  assert.match(html, /Adesão em 3 meses/);
  assert.match(html, /proteção após/);
  assert.match(html, /transmissão pós-vacina/);
  assert.match(html, /867,3 mil/);
  assert.match(html, /6,2%/);
  assert.match(html, /35% central · 10%–100%/);
  assert.match(html, /9,13% · 7,21% · 83,66%/);
  assert.match(html, /0% · 93% · 97%/);
  assert.match(html, /0 pp no cenário central/);
  assert.match(html, /Falha primária significa ausência de resposta/);
  assert.match(html, /falha secundária preserva alguma imunidade/);
  assert.match(html, /100% representa o limite conservador/);
  assert.match(html, /wwwnc\.cdc\.gov\/eid\/article\/30\/9\/24-0150_article/);
  assert.match(html, /Mapa de São Paulo, Guarulhos e São Bernardo do Campo/);
  assert.match(html, /Quatro carrosséis e duas lâminas sobre criação com IA/);
  assert.match(html, /href="\/share\/impacto-direto\.gif"/);
  assert.match(html, /href="\/share\/mapa-vivo\.gif"/);
  assert.match(html, /href="\/share\/lado-a-lado\.gif"/);
  assert.match(html, /href="\/share\/cem-pessoas\.gif"/);
  assert.match(html, /href="\/share\/ia-nao-e-chat\.png"/);
  assert.match(html, /href="\/share\/criando-com-ia\.png"/);
  assert.match(html, /Legendas prontas/);
  assert.match(html, /Um texto para cada carrossel/);
  assert.match(html, /href="\/share\/legendas\/impacto-direto\.txt"/);
  assert.match(html, /IA não é chat\. Também pode ser mapa, modelo e hipótese visível/);
  assert.match(html, /og-share\.png/);
  assert.match(html, /href="mailto:contato@matesia\.com\.br"/);
  assert.match(html, /Contato · contato@matesia\.com\.br/);
  assert.match(html, /casos confirmados entre residentes da capital; nenhum óbito/);
  assert.match(html, /O Brasil soma 24 casos confirmados em 2026/);
  assert.match(html, /23 estão no estado de São Paulo/);
  assert.match(html, /20 são de residentes do município de São Paulo/);
  assert.match(html, /modelo continua partindo de 23 infecções iniciais/);
  assert.match(html, /boletim-sarampo-n-7_se-32_2026-pdf/);
  assert.match(html, /painel-exantematicas/);
  assert.match(html, /Última revisão: 14 de agosto de 2026/);
  assert.doesNotMatch(html, /entrar|login|sign in|codex-preview/i);
});

test("keeps the multigroup assumptions and mobile safeguards explicit", async () => {
  const [hero, explorer, model, page, css] = await Promise.all([
    readFile(new URL("../app/SpreadHero.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/ModelExplorer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/measles-model.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(model, /CAMPAIGN_POPULATION = 14_095_215/);
  assert.match(model, /CAMPAIGN_DAYS = 90/);
  assert.match(model, /PROTECTION_DELAY_DAYS = 14/);
  assert.match(model, /ONE_DOSE_EFFECTIVENESS = 0\.93/);
  assert.match(model, /TWO_DOSE_EFFECTIVENESS = 0\.97/);
  assert.match(model, /DEFAULT_BREAKTHROUGH_TRANSMISSION = 0\.35/);
  assert.match(model, /BREAKTHROUGH_TRANSMISSION_RANGE = \[0\.1, 1\]/);
  assert.match(model, /zeroDose \* \(1 - uptake\)/);
  assert.match(model, /oneDose \* \(1 - uptake\) \+ zeroDose \* uptake/);
  assert.match(model, /twoDose \+ oneDose \* uptake/);
  assert.match(hero, /3504 \+ newDoseUptake \* 7919/);
  assert.match(hero, /pessoas infectadas\*/);
  assert.match(hero, /Parcela da população combinada/);
  assert.match(explorer, /6 meses a 59 anos que tomam a dose nova/);
  assert.match(explorer, /Transmissão se vacinado pegar/);
  assert.doesNotMatch(explorer, /Cobertura com 2ª dose/);
  assert.doesNotMatch(`${hero}\n${explorer}\n${model}`, /CAMPAIGN_EFFECTIVENESS|\* 0\.95/);
  assert.match(page, /População combinada dos três municípios: 14\.095\.215/);
  assert.match(css, /@media \(max-width: 800px\)/);
  assert.match(css, /\.controls, \.results, \.formula-card \{ min-width: 0;/);
  assert.match(css, /\.dose-formula-grid \{ grid-template-columns: 1fr 1fr;/);
});

test("calculates the central and boundary scenarios from the shared model", async () => {
  const modelUrl = new URL("../app/measles-model.ts", import.meta.url);
  modelUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const model = await import(modelUrl.href);

  assert.ok(Math.abs(model.DOSE_ONE_OR_MORE_COVERAGE * 100 - 90.8696) < 0.001);
  assert.ok(Math.abs(model.DOSE_TWO_OR_MORE_COVERAGE * 100 - 83.6552) < 0.001);
  assert.ok(Math.abs(model.BASE_EFFECTIVE_IMMUNITY - 87.8549) < 0.001);
  assert.ok(Math.abs(model.MAX_EFFECTIVE_IMMUNITY - 96.6348) < 0.001);
  assert.equal(model.containmentUptakePercent(), 34);
  assert.ok(model.effectiveReAfterCampaign(33) > 1);
  assert.ok(model.effectiveReAfterCampaign(34) < 1);

  const noCampaign = model.simulateTwelveMonths(0);
  const fullCampaign = model.simulateTwelveMonths(100);
  assert.equal(noCampaign.projectedCases, 867_317);
  assert.equal(model.simulateTwelveMonths(50).projectedCases, 1_068);
  assert.ok(model.effectiveImmunityPercent(81) < 95);
  assert.ok(model.effectiveImmunityPercent(82) >= 95);
  assert.equal(fullCampaign.projectedCases, 375);
  assert.ok(fullCampaign.projectedCases < noCampaign.projectedCases);
});

test("ships four square WhatsApp-ready GIFs", async () => {
  const slugs = ["impacto-direto", "mapa-vivo", "lado-a-lado", "cem-pessoas"];

  for (const slug of slugs) {
    const file = new URL(`../public/share/${slug}.gif`, import.meta.url);
    const [buffer, metadata] = await Promise.all([readFile(file), stat(file)]);
    assert.equal(buffer.subarray(0, 6).toString("ascii"), "GIF89a");
    assert.equal(buffer.readUInt16LE(6), 720);
    assert.equal(buffer.readUInt16LE(8), 720);
    assert.ok(metadata.size < 1_000_000, `${slug}.gif should stay below 1 MB`);
  }
});

test("ships every GIF frame as a seven-image square carousel", async () => {
  const slugs = ["impacto-direto", "mapa-vivo", "lado-a-lado", "cem-pessoas"];
  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  for (const slug of slugs) {
    for (let frame = 1; frame <= 7; frame += 1) {
      const filename = `${String(frame).padStart(2, "0")}.png`;
      const file = new URL(`../public/share/carrossel/${slug}/${filename}`, import.meta.url);
      const [buffer, metadata] = await Promise.all([readFile(file), stat(file)]);
      assert.deepEqual(buffer.subarray(0, 8), pngSignature);
      assert.equal(buffer.readUInt32BE(16), 720);
      assert.equal(buffer.readUInt32BE(20), 720);
      assert.ok(metadata.size < 2_000_000, `${slug}/${filename} should stay below 2 MB`);
    }

    const [firstFrame, secondFrame, aiCard, creativeCard] = await Promise.all([
      readFile(new URL(`../public/share/carrossel/${slug}/01.png`, import.meta.url)),
      readFile(new URL(`../public/share/carrossel/${slug}/02.png`, import.meta.url)),
      readFile(new URL("../public/share/ia-nao-e-chat.png", import.meta.url)),
      readFile(new URL("../public/share/criando-com-ia.png", import.meta.url)),
    ]);
    assert.deepEqual(firstFrame, aiCard, `${slug} should open with IA não é chat`);
    assert.deepEqual(secondFrame, creativeCard, `${slug} should continue with Criando com IA`);
  }
});

test("ships one tailored caption for every carousel", async () => {
  const slugs = ["impacto-direto", "mapa-vivo", "lado-a-lado", "cem-pessoas"];
  for (const slug of slugs) {
    const caption = await readFile(new URL(`../public/share/legendas/${slug}.txt`, import.meta.url), "utf8");
    assert.match(caption, /IA não é chat/);
    assert.match(caption, /vacina\.matesia\.com\.br/);
    assert.ok(caption.length > 500, `${slug} should have a developed caption`);
  }
});

test("ships one Instagram-ready animated carousel card", async () => {
  const slugs = ["impacto-direto", "mapa-vivo", "lado-a-lado", "cem-pessoas"];
  for (const slug of slugs) {
    const video = new URL(`../public/share/${slug}-animado.mp4`, import.meta.url);
    const [metadata, header] = await Promise.all([stat(video), readFile(video)]);

    assert.equal(header.subarray(4, 8).toString("ascii"), "ftyp");
    assert.ok(metadata.size < 10_000_000, `${slug} animated card should stay below 10 MB`);
  }
});

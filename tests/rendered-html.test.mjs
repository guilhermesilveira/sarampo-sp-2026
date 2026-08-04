import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
  assert.match(html, /adesão distribuída em 3 meses, ⅓ por mês/);
  assert.match(html, /1,19 milhões/);
  assert.match(html, /8,5%/);
  assert.match(html, /Mapa de São Paulo, Guarulhos e São Bernardo do Campo/);
  assert.match(html, /href="mailto:contato@matesia\.com\.br"/);
  assert.match(html, /Contato · contato@matesia\.com\.br/);
  assert.doesNotMatch(html, /entrar|login|sign in|codex-preview/i);
});

test("keeps population, dose wording, and mobile safeguards explicit", async () => {
  const [hero, model, page, css] = await Promise.all([
    readFile(new URL("../app/SpreadHero.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/ModelExplorer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(hero, /CAMPAIGN_POPULATION = 14_095_215/);
  assert.match(hero, /CAMPAIGN_DAYS = 90/);
  assert.match(hero, /3504 \+ newDoseUptake \* 7919/);
  assert.match(hero, /pessoas infectadas\*/);
  assert.match(hero, /Parcela da população combinada/);
  assert.match(model, /6 meses a 59 anos que tomam a dose nova/);
  assert.doesNotMatch(model, /Cobertura com 2ª dose/);
  assert.match(page, /População combinada dos três municípios: 14\.095\.215/);
  assert.match(css, /@media \(max-width: 800px\)/);
  assert.match(css, /\.controls, \.results, \.formula-card \{ min-width: 0;/);
});

# Imunidade em números — Sarampo SP 2026

Simulador independente com dados públicos sobre vacinação contra o sarampo nos municípios da campanha em São Paulo (São Paulo, Guarulhos e São Bernardo do Campo).

Publicado em [vacina.matesia.com.br](https://vacina.matesia.com.br).

## Pré-requisitos

- Node.js `>=22.13.0`

## Rodar localmente

```bash
npm install
npm run dev
```

## Build e testes

```bash
npm run build
npm test
npm run lint
```

## Estrutura

- `app/` — aplicação web (`vinext` / React / Next App Router), modelo epidemiológico (`app/measles-model.ts`) e dados públicos (`app/data/`).
- `public/data/` — GeoJSON do estado de São Paulo.
- `public/share/` e `scripts/` — geração de peças visuais, GIFs e carrosséis explicativos.
- `tests/` — validação do HTML renderizado e das legendas.

## Licença

MIT — veja [LICENSE](LICENSE).

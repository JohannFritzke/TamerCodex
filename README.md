# Tamer Codex

Banco de dados e ferramentas de **Digimon Story: Time Stranger**, em português e inglês: lista de Digimon, página de cada Digimon com stats, resistências, skills e planejador de evolução, montador de times, lista de skills e ranking.

Projeto de fãs, sem vínculo com a Bandai Namco. Digimon é marca registrada de seus donos.

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui, com hospedagem na Vercel. Os dados do jogo são JSON estáticos gerados pelo pipeline em `pipeline/`.

## Rodando o site

```bash
npm install
npm run dev
```

## Estrutura

| Pasta | O que tem |
|---|---|
| `app/`, `components/`, `lib/`, `hooks/` | O site (Next.js + shadcn/ui) |
| `data/dist/` | Dados do jogo prontos para o site (gerados, versionados) |
| `data/types.ts` | Tipos TypeScript desses dados |
| `data/manual/` | Dados de DLCs que não foram extraídas, preenchidos à mão |
| `pipeline/` | Extração e montagem dos dados a partir do jogo instalado |
| `prototypes/v1/` | Protótipo navegável aprovado (referência de layout) |
| `docs/` | Documentação do pipeline e verificação dos dados |

## Dados do jogo

Os dados vêm da instalação do jogo na Steam, extraídos com o [MVGLTools](https://github.com/SydMontague/MVGLTools). Cobertura atual: jogo base + Pacote 1 + bônus de pré-venda. Detalhes em [docs/pipeline.md](docs/pipeline.md).

```bash
npm run data:setup     # baixa o MVGLTools para tools/
npm run data:extract   # extrai as tabelas do jogo para data/raw/ (não versionado)
npm run data:build     # gera data/dist/*.json e valida
```

## Componentes shadcn/ui

```bash
npx shadcn@latest add <componente>
```

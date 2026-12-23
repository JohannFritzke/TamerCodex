# dsts-dex (nome provisório)

Banco de dados e ferramentas para fãs de **Digimon Story: Time Stranger**. Site em PT-BR, feito por fãs. Não é afiliado à Bandai Namco.

## Pipeline de dados

Os dados vêm direto dos arquivos do jogo (cópia de PC/Steam), via [MVGLTools](https://github.com/SydMontague/MVGLTools).

```
npm run data:setup        # baixa o MVGLTools para tools/
npm run data:extract      # extrai as tabelas do jogo para data/raw/   (~15 s)
npm run data:build   # gera data/dist/*.json para o site e valida contra os textos do jogo
```

Se o jogo não estiver no caminho padrão do Steam, crie `pipeline/config.local.json`:

```json
{ "gameDataPath": "D:/SteamLibrary/steamapps/common/Digimon Story Time Stranger/gamedata" }
```

### Camadas e DLCs

O jogo guarda o conteúdo em camadas, e o `extract` descobre todas sozinho:

| Camada | Arquivo | Conteúdo |
|---|---|---|
| `base` | `app_0.dx11.mvgl` + `app_textNN` | jogo original |
| `patch` | `patch.dx11.mvgl` + `patch_textNN` | atualizações (substitui linhas da base) |
| `addcont_NN` | `addcont_NN.dx11.mvgl` + `addcont_NN_textNN` | uma por DLC instalada (NN = id em `dlc_info`) |

**Para adicionar uma DLC nova:** instale-a, rode `npm run data:extract && npm run data:build` e, se quiser um nome bonito, cadastre-a em `pipeline/packs.json`. Uma DLC que não temos pode ser preenchida à mão em `data/manual/<pack>/` (ver o README de lá).

### Saída (`data/dist/`)

| Arquivo | Conteúdo |
|---|---|
| `digimon.json` | Digimon jogáveis (com número no Field Guide): stats base e no nível 99, resistências, atributo, geração, traits, skills, evolução, Jogress, perfil |
| `skills.json` | Skills usadas pelos Digimon: tipo, alvo, elemento, poder, hits, custo de PE, precisão, crítico, efeitos, condições, dreno, recuo. `description` = texto oficial (quando existe); `summary` = resumo gerado em pt/en |
| `growth.json` | 18 curvas de crescimento (ganho de stats por nível), para calcular stats em qualquer nível |
| `lookups.json` | Nomes de gerações, atributos, elementos, traits, personalidades, stats, efeitos e alvos em pt/en/ja, mais os modelos de texto do jogo |
| `packs.json` | Jogo base e DLCs, com status (`extracted`, `manual`, `pending`) e contagem |
| `meta.json` | Data do build e build do Steam usado |

O mapa de colunas das tabelas está em `pipeline/schema/columns.json`. Cada campo tem um nível de confiança; os campos `inferred` ainda precisam ser conferidos no jogo (ver `docs/verificacao.md`).

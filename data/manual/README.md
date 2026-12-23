# Dados manuais

Use esta pasta para packs que não podem ser extraídos do jogo, por exemplo uma DLC que não temos instalada.

```
data/manual/<pack>/digimon.json   lista de Digimon, no mesmo formato de data/dist/digimon.json
data/manual/<pack>/skills.json    (opcional) skills novas, no mesmo formato de data/dist/skills.json
```

- `<pack>` é a chave usada em `pipeline/packs.json` (`addcont_02` = Episode Pack 2, `addcont_03` = Episode Pack 3).
- O build só usa a pasta manual se o pack **não** foi extraído do jogo. Quando a DLC for instalada e extraída, os dados oficiais substituem os manuais automaticamente, sem precisar apagar nada.
- Campos que não souber, deixe `null`. Os ids de Digimon e skills manuais devem usar valores altos (ex.: 9000+) para não colidir com ids do jogo.

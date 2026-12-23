# Verificação do mapa de colunas

O mapeamento é o mesmo para todas as linhas de uma tabela. Se uma coluna está certa para alguns itens, está certa para todos. Por isso verificamos amostras que cubram cada coluna, mais uma validação automática (`npm run validate`) contra os textos do próprio jogo, que roda a cada build.

## Validação automática (a cada build)

As skills que têm descrição escrita no jogo servem de gabarito:

| Verificação | Resultado |
|---|---|
| Alvo da skill | 96/96 |
| Elemento, tipo (físico/mágico), poder e hits | 51/51 |
| Trait com dano bônus | 46/46 |
| Efeitos (chance, valor, turnos) | 23/23 |
| Resumo gerado cobre o texto oficial (informativo) | 88/96, e as 8 restantes têm descrição oficial |

Se um patch do jogo mudar o layout das tabelas, essas verificações falham e o build para.

## Confirmado com fontes externas

| Campo | Como foi conferido |
|---|---|
| Atributo | BlitzGreymon = Vírus (no jogo) |
| Stats base | Agumon 595/176/375/250/105/150/205 = Grindosaur |
| Personalidade padrão | Agumon = Daring/Destemido (Grindosaur) |
| Resistências | Agumon, BlueMeramon (Nightly Gaming Binge); Omnimon (Game8) |
| Parceiros de Jogress | Omnimon = WarGreymon + MetalGarurumon |
| Custo de PE e poder | Wyvern's Breath 325/115, Power Energy III 170/75 (Grindosaur) |
| Curvas de crescimento / nível 99 | Agumon (Elo da Coragem): (base + curva) x 1.75 = Game8 nível 99 com Agent Skills no máximo, exato em DEF/INT/ESP/VEL |

## Observações
- **Stats exibidos no jogo** = base × modificadores. A personalidade e as Agent Skills mudam o valor final; por exemplo, Agumon com Daring aparece com 714/450/180 de PV/ATQ/ESP (x1.2).
- No Agumon (Elo da Coragem) do Game8, PV/PE/ATQ têm um bônus extra além do x1.75 (provavelmente da personalidade). Ainda não foi decodificado.

## Ainda por conferir
- Significado do "tier" das skills especiais (1, 2, 3).
- Algumas mecânicas raras de skill: poder variável ("30 ou 120"), troca de modo.
- Colunas da condição de evolução marcadas como `unknown` em `pipeline/schema/columns.json`.

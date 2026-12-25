# PCPE Agente: agenda de estudo

App de estudo para o concurso da **Polícia Civil de Pernambuco (PCPE), cargo de Agente de Polícia** (banca Cebraspe).
Roda como um artifact do Claude: https://claude.ai/artifact/UNEEVmPUT6wycPF1VMdnmv

## O que tem aqui

| Pasta / arquivo | O que é |
|---|---|
| `index.html` | O app inteiro: painel, agenda, edital, progresso, simulados, flashcards e a Dina |
| `assets/dina3d.js` | A Dina em 3D (Three.js), com respiração, piscadas, poses e reações ao toque |
| `assets/dina/` | Poses da Dina em imagem (usadas quando o 3D não carrega) e ícones das recompensas |
| `widgets/contagem/` | Widget do iPhone/iPad: dias até a prova |
| `widgets/missoes/` | Widget do iPhone/iPad: missões do dia, com check |
| `widgets/flashcards/` | Widget do iPhone/iPad: sessões de flashcards do dia (meta 150) |

O progresso (assuntos estudados, notas, cartas, revisões) **não** fica neste repositório: ele é salvo na conta do app, com cópias diárias de segurança.

## Como o app funciona

### Agenda e assuntos
- 1 assunto novo por dia, na ordem de prevalência de cada matéria.
- D0 (primeiro contato + questões), D1 (20 questões no dia seguinte) e depois revisões espaçadas.
- Escada de revisão: D1 → D7 → D21 → D50 → a cada 60 dias. Gramática do Português: D1 → D3 → D7 → D14 → D30 → D60.
- Nota baixa encurta o intervalo (abaixo de 60%: 40% do intervalo; abaixo de 70%: 55%; abaixo de 80%: 75%). Abaixo de 70% o assunto ganha a etiqueta **Foco**.

### Revisões de matéria
- No máximo **5 revisões por dia**. Folgas e dias de simulado geral ficam sem revisão.
- Assuntos da mesma matéria no mesmo dia viram **1 bloco de questões mistas**: cada 3 assuntos contam como 1 revisão.
- Uma vez por dia, as atrasadas (piores notas primeiro) entram nos primeiros dias com vaga. Nenhuma revisão é antecipada.
- A tela da revisão mostra os blocos separados, com barra de progresso e "Dever cumprido ✓" no fim.

### Flashcards
- Meta do dia: **150 cartas** em 2 blocos de 75 (manhã e noite). Cada bloco: **50 revisões de hoje + 25 novas**.
- As novas entram em rodízio entre as matérias (1 de cada por vez), para o deck não ficar repetitivo.
- **Atrasadas** são uma dívida: ficam num deck separado (50 por sessão, das mais antigas primeiro) e somam na meta do dia.
- Respostas: Acertei (sobe de nível: volta em 1, 3, 7, 15 e 30 dias), Errei (volta amanhã), Dúvida (volta no fim da sessão).
- Decks por matéria e por subpasta (ex.: Informática › Malware).

### Dina
Mascote com carreira de 60 dias de estudo, humores, falas (com ou sem palavrões), recompensas e energia por janela de estudo concluída.

### Segurança dos dados
- O app só grava na conta depois de carregar a cópia da conta.
- Recusa salvar uma versão com bem menos progresso do que a anterior.
- Cópia diária automática (30 dias) e restauração pela tela **Cópias**.

## Histórico
Veja [CHANGELOG.md](CHANGELOG.md).

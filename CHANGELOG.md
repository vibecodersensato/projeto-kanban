# Histórico de versões

Todas as mudanças relevantes deste projeto são registradas aqui.

## [Não lançado]

### Alterado

- Redesign compacto dos cartões e menu único de ações: cartões sem barra inferior de botões redundantes (clique no cartão abre diretamente os detalhes e o botão ícone `⋯` no canto superior direito abre um menu contextual único ajustado às bordas no computador e em gaveta inferior no celular).
- Arraste entre colunas pelas abas no celular: ao arrastar um cartão pela alça dedicada até as abas de coluna no topo, a aba é destacada como alvo de soltura (movendo ao soltar ou trocando automaticamente para a nova coluna após breve pausa), com cartões mais compactos sem seletor inline e menu explícito de ações (`⋯ Ações`) acessível em todos os dispositivos.
- Arrastar e soltar dinâmico de cartões com eventos unificados de ponteiro: o cartão acompanha diretamente o cursor (no mouse) ou o dedo pela alça dedicada (no toque) com sombra elevada e leve inclinação, enquanto um espaço pontilhado indica em tempo real a posição exata de encaixe entre cartões ou colunas, com cancelamento pela tecla `Esc`.
- Interatividade aprimorada para telas sensíveis ao toque, mouse e dispositivos híbridos: alvos mínimos de toque (44×44 px) com espaçamento adequado, arrastar por toque restrito à alça dedicada sem conflitar com a rolagem, menu explícito de ações no toque, efeitos de hover isolados para mouse, janelas em gaveta inferior no celular com campos visíveis acima do teclado virtual e prevenção de zoom acidental.
- Interface atualizada com paleta azulada suave nos temas claro e escuro, barra superior unificada com seletor rápido de quadro, navegação inferior no celular, pills de filtro rápido por etiqueta e por coluna, destaque de limite excedido na coluna, barra de progresso por quadro, faixa de cartão vencido e botão de conclusão rápida no modal de detalhes, além de notificações toast ao concluir ou restaurar cartões.

### Adicionado

- Gestão de múltiplos quadros (até 10 quadros independentes com criação, renomeação, reordenação e exclusão).
- Gestão de colunas (1 a 8 por quadro) com realocação de cartões ao excluir, limite opcional por coluna com aviso em destaque e contadores de vencidos e vencendo hoje.
- Arquivamento de cartões concluídos da última coluna e restauração a partir da janela de arquivados.
- Exportação e restauração de cópia de segurança completa em arquivo `.json` com validação e confirmação.
- Edição de cartões em janela de detalhes com descrição (até 1.000 caracteres), até 5 etiquetas coloridas com sugestão rápida e exclusão com confirmação.
- Reordenação de cartões dentro da mesma coluna por arrastar ou pelos botões de subir e descer.
- Barra de busca por texto (título e descrição) e filtro por etiqueta, com contador de visíveis por coluna e opção de limpar filtros.
- Quadro inicial padrão com as colunas `A fazer`, `Fazendo` e `Feito` e salvamento automático no armazenamento local do navegador.
- Criação de cartões com validação de título (1 a 100 caracteres), contador em tempo real e prazo opcional.
- Movimentação de cartões entre colunas por arrastar e soltar e também sem arrastar (via teclado ou toque), com navegação por abas no celular.
- Destaque visual e textual para cartões **Vencido**, **Vence hoje** e **Concluído**, além de alternância entre tema claro e tema escuro.

## [0.1.0] - 2026-11-29

Início do projeto.

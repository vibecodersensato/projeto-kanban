import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_BOARDS,
  MAX_CARDS_PER_BOARD,
  MAX_COLUMNS_PER_BOARD,
  MAX_DESCRIPTION_LENGTH,
  MAX_TAGS_PER_CARD,
  MAX_TAG_NAME_LENGTH,
  MAX_TITLE_LENGTH,
  addBoard,
  addCard,
  addColumn,
  archiveCard,
  createDefaultState,
  deleteBoard,
  deleteCard,
  deleteColumn,
  filterCards,
  formatDueDateBR,
  getActiveBoard,
  getBoardDueSummary,
  getBoardTags,
  getDueStatus,
  getTodayISO,
  moveCard,
  renameBoard,
  renameColumn,
  reorderBoard,
  reorderCard,
  reorderColumn,
  restoreArchivedCard,
  selectBoard,
  setColumnLimit,
  updateCard,
} from '../js/domain/board-service.js';

describe('board-service', () => {
  it('cria o quadro inicial padrão com as colunas A fazer, Fazendo e Feito', () => {
    const state = createDefaultState();
    const board = getActiveBoard(state);

    assert.equal(state.version, 1);
    assert.ok(board);
    assert.deepEqual(
      board.columns.map((c) => c.name),
      ['A fazer', 'Fazendo', 'Feito'],
    );
    assert.deepEqual(board.cards, []);
  });

  it('valida título obrigatório entre 1 e 100 caracteres', () => {
    const baseState = createDefaultState();

    const empty = addCard(baseState, { title: '   ' });
    assert.equal(empty.ok, false);
    assert.match(empty.error, /vazio/i);

    const exact100 = 'a'.repeat(MAX_TITLE_LENGTH);
    const valid100 = addCard(baseState, { title: `  ${exact100}  ` });
    assert.equal(valid100.ok, true);
    assert.equal(valid100.card.title, exact100);
    assert.equal(valid100.card.columnId, 'col-todo');

    const tooLong = addCard(baseState, { title: 'a'.repeat(MAX_TITLE_LENGTH + 1) });
    assert.equal(tooLong.ok, false);
    assert.match(tooLong.error, /100/);
  });

  it('bloqueia criação ao atingir o limite de 500 cartões no quadro', () => {
    let state = createDefaultState();
    const fullCards = Array.from({ length: MAX_CARDS_PER_BOARD }, (_, idx) => ({
      id: `card-${idx}`,
      columnId: 'col-todo',
      title: `Tarefa ${idx + 1}`,
      dueDate: null,
    }));
    state = {
      ...state,
      boards: [{ ...state.boards[0], cards: fullCards }],
    };

    const result = addCard(state, { title: 'Cartão excedente' });
    assert.equal(result.ok, false);
    assert.match(result.error, /500/);
  });

  it('move cartão entre colunas e rejeita cartão ou coluna inexistente', () => {
    const initial = createDefaultState();
    const created = addCard(initial, { title: 'Revisar layout' });
    assert.equal(created.ok, true);

    const moved = moveCard(created.state, created.card.id, 'col-doing');
    assert.equal(moved.ok, true);
    assert.equal(getActiveBoard(moved.state).cards[0].columnId, 'col-doing');

    const missingCard = moveCard(moved.state, 'card-inexistente', 'col-done');
    assert.equal(missingCard.ok, false);

    const missingCol = moveCard(moved.state, created.card.id, 'col-inexistente');
    assert.equal(missingCol.ok, false);
  });

  it('calcula status de prazo vencido, vence hoje, agendado e concluído', () => {
    const today = '2026-03-10';
    const lastCol = 'col-done';

    const overdueCard = {
      id: 'c1',
      columnId: 'col-todo',
      title: 'Entrega atrasada',
      dueDate: '2026-03-09',
    };
    assert.equal(getDueStatus(overdueCard, today, lastCol), 'overdue');

    const dueTodayCard = {
      id: 'c2',
      columnId: 'col-doing',
      title: 'Entrega de hoje',
      dueDate: '2026-03-10',
    };
    assert.equal(getDueStatus(dueTodayCard, today, lastCol), 'due-today');

    const futureCard = {
      id: 'c3',
      columnId: 'col-todo',
      title: 'Entrega futura',
      dueDate: '2026-03-12',
    };
    assert.equal(getDueStatus(futureCard, today, lastCol), 'scheduled');

    const donePastCard = {
      id: 'c4',
      columnId: 'col-done',
      title: 'Concluída após prazo',
      dueDate: '2026-03-09',
    };
    assert.equal(getDueStatus(donePastCard, today, lastCol), 'done');

    const noDueCard = {
      id: 'c5',
      columnId: 'col-todo',
      title: 'Sem prazo',
      dueDate: null,
    };
    assert.equal(getDueStatus(noDueCard, today, lastCol), 'none');
  });

  it('aceita cartão criado com prazo passado fora da última coluna como vencido', () => {
    const state = createDefaultState();
    const created = addCard(state, {
      title: 'Pendência antiga',
      dueDate: '2026-03-09',
      columnId: 'col-todo',
    });

    assert.equal(created.ok, true);
    assert.equal(
      getDueStatus(created.card, '2026-03-10', 'col-done'),
      'overdue',
    );
  });

  it('rejeita data inválida e formata data ISO no padrão brasileiro', () => {
    const state = createDefaultState();
    const invalid = addCard(state, {
      title: 'Com data inválida',
      dueDate: '2026-02-30',
    });
    assert.equal(invalid.ok, false);
    assert.equal(formatDueDateBR('2026-11-29'), '29/11/2026');
    assert.equal(getTodayISO(new Date(2026, 2, 10)), '2026-03-10');
  });

  it('edita título, descrição, prazo e até 5 etiquetas respeitando limites', () => {
    const initial = createDefaultState();
    const created = addCard(initial, { title: 'Orçamento inicial' });

    const updated = updateCard(created.state, created.card.id, {
      title: 'Orçamento aprovado',
      description: 'Enviar versão final em PDF para o cliente.',
      dueDate: '2026-12-05',
      tags: [
        { name: 'Cliente A', color: 'blue' },
        { name: 'Urgente', color: 'red' },
      ],
    });
    assert.equal(updated.ok, true);
    assert.equal(updated.card.title, 'Orçamento aprovado');
    assert.equal(updated.card.tags.length, 2);

    const longDesc = updateCard(updated.state, created.card.id, {
      description: 'x'.repeat(MAX_DESCRIPTION_LENGTH + 1),
    });
    assert.equal(longDesc.ok, false);
    assert.match(longDesc.error, /1\.?000/);

    const tooManyTags = updateCard(updated.state, created.card.id, {
      tags: Array.from({ length: MAX_TAGS_PER_CARD + 1 }, (_, idx) => ({
        name: `Tag ${idx + 1}`,
        color: 'blue',
      })),
    });
    assert.equal(tooManyTags.ok, false);
    assert.match(tooManyTags.error, /5 etiquetas/);

    const longTag = updateCard(updated.state, created.card.id, {
      tags: [{ name: 't'.repeat(MAX_TAG_NAME_LENGTH + 1), color: 'green' }],
    });
    assert.equal(longTag.ok, false);
    assert.match(longTag.error, /30/);
  });

  it('exclui cartão existente e rejeita exclusão de cartão inexistente', () => {
    const initial = createDefaultState();
    const created = addCard(initial, { title: 'Cartão temporário' });

    const deleted = deleteCard(created.state, created.card.id);
    assert.equal(deleted.ok, true);
    assert.equal(getActiveBoard(deleted.state).cards.length, 0);

    const missing = deleteCard(deleted.state, 'nao-existe');
    assert.equal(missing.ok, false);
  });

  it('reordena cartões dentro da mesma coluna por direção e índice sem afetar outras colunas', () => {
    let state = createDefaultState();
    state = addCard(state, { title: 'Primeiro', columnId: 'col-todo' }).state;
    state = addCard(state, { title: 'Outro bloco', columnId: 'col-doing' }).state;
    state = addCard(state, { title: 'Segundo', columnId: 'col-todo' }).state;
    state = addCard(state, { title: 'Terceiro', columnId: 'col-todo' }).state;

    const thirdId = getActiveBoard(state).cards.find(
      (c) => c.title === 'Terceiro',
    ).id;
    const movedUp = reorderCard(state, thirdId, { direction: 'up' });
    assert.equal(movedUp.ok, true);

    const todoTitlesAfterUp = getActiveBoard(movedUp.state)
      .cards.filter((c) => c.columnId === 'col-todo')
      .map((c) => c.title);
    assert.deepEqual(todoTitlesAfterUp, ['Primeiro', 'Terceiro', 'Segundo']);

    const movedToTop = reorderCard(movedUp.state, thirdId, { targetIndex: 0 });
    const todoTitlesAtTop = getActiveBoard(movedToTop.state)
      .cards.filter((c) => c.columnId === 'col-todo')
      .map((c) => c.title);
    assert.deepEqual(todoTitlesAtTop, ['Terceiro', 'Primeiro', 'Segundo']);

    const doingCards = getActiveBoard(movedToTop.state).cards.filter(
      (c) => c.columnId === 'col-doing',
    );
    assert.equal(doingCards.length, 1);
    assert.equal(doingCards[0].title, 'Outro bloco');
  });

  it('filtra cartões por texto (título e descrição) e por etiqueta, listando etiquetas únicas', () => {
    let state = createDefaultState();
    const c1 = addCard(state, {
      title: 'Revisar contrato',
      description: 'Ajustar cláusula da loja Alpha',
      tags: [{ name: 'Cliente Alpha', color: 'blue' }],
    });
    state = c1.state;
    const c2 = addCard(state, {
      title: 'Criar logo',
      description: 'Proposta inicial',
      tags: [{ name: 'Portfólio', color: 'purple' }],
    });
    state = c2.state;

    const board = getActiveBoard(state);
    assert.deepEqual(
      getBoardTags(board).map((t) => t.name),
      ['Cliente Alpha', 'Portfólio'],
    );

    const byDesc = filterCards(board.cards, { query: 'ALPHA' });
    assert.equal(byDesc.length, 1);
    assert.equal(byDesc[0].title, 'Revisar contrato');

    const byTag = filterCards(board.cards, { tagName: 'portfólio' });
    assert.equal(byTag.length, 1);
    assert.equal(byTag[0].title, 'Criar logo');

    const combinedEmpty = filterCards(board.cards, {
      query: 'logo',
      tagName: 'Cliente Alpha',
    });
    assert.equal(combinedEmpty.length, 0);
  });

  it('gerencia até 10 quadros independentes e impede apagar o último quadro', () => {
    let state = createDefaultState();
    const firstId = state.boards[0].id;

    assert.equal(deleteBoard(state, firstId).ok, false);

    for (let i = 2; i <= MAX_BOARDS; i += 1) {
      const res = addBoard(state, `Projeto ${i}`);
      assert.equal(res.ok, true);
      state = res.state;
    }

    assert.equal(state.boards.length, MAX_BOARDS);
    assert.equal(addBoard(state, 'Projeto 11').ok, false);

    const renamed = renameBoard(state, firstId, 'Projeto Principal');
    assert.equal(renamed.ok, true);
    assert.equal(renamed.state.boards[0].name, 'Projeto Principal');

    const reordered = reorderBoard(renamed.state, firstId, 'down');
    assert.equal(reordered.ok, true);
    assert.equal(reordered.state.boards[1].id, firstId);

    const selected = selectBoard(reordered.state, firstId);
    assert.equal(selected.ok, true);
    assert.equal(selected.state.activeBoardId, firstId);

    const deleted = deleteBoard(selected.state, firstId);
    assert.equal(deleted.ok, true);
    assert.equal(deleted.state.boards.length, MAX_BOARDS - 1);
  });

  it('gerencia colunas de 1 a 8, limites WIP, realocação na exclusão e resumo de prazos', () => {
    let state = createDefaultState();
    for (let i = 4; i <= MAX_COLUMNS_PER_BOARD; i += 1) {
      const res = addColumn(state, { name: `Etapa ${i}`, limit: 2 });
      assert.equal(res.ok, true);
      state = res.state;
    }
    assert.equal(addColumn(state, { name: 'Etapa 9' }).ok, false);

    const board = getActiveBoard(state);
    const col4Id = board.columns[3].id;
    state = renameColumn(state, col4Id, 'Em revisão').state;
    state = setColumnLimit(state, col4Id, 3).state;
    state = reorderColumn(state, col4Id, 'left').state;
    assert.equal(getActiveBoard(state).columns[2].name, 'Em revisão');

    const cardInCol4 = addCard(state, {
      title: 'Item em revisão',
      columnId: col4Id,
      dueDate: '2026-03-09',
    });
    state = cardInCol4.state;
    state = addCard(state, {
      title: 'Item de hoje',
      columnId: 'col-todo',
      dueDate: '2026-03-10',
    }).state;

    const summary = getBoardDueSummary(getActiveBoard(state), '2026-03-10');
    assert.equal(summary.overdueCount, 1);
    assert.equal(summary.dueTodayCount, 1);

    const movedOnDelete = deleteColumn(state, col4Id, {
      moveToColumnId: 'col-doing',
    });
    assert.equal(movedOnDelete.ok, true);
    assert.equal(
      getActiveBoard(movedOnDelete.state).cards.some(
        (c) => c.id === cardInCol4.card.id && c.columnId === 'col-doing',
      ),
      true,
    );
  });

  it('arquiva cartões apenas da última coluna e restaura para a última coluna atual', () => {
    let state = createDefaultState();
    const cTodo = addCard(state, { title: 'Na fila', columnId: 'col-todo' });
    state = cTodo.state;
    assert.equal(archiveCard(state, cTodo.card.id).ok, false);

    const cDone = addCard(state, { title: 'Entregue', columnId: 'col-done' });
    state = cDone.state;
    const archived = archiveCard(state, cDone.card.id);
    assert.equal(archived.ok, true);
    assert.equal(getActiveBoard(archived.state).cards.length, 1);
    assert.equal(getActiveBoard(archived.state).archivedCards.length, 1);

    const withNewLastCol = addColumn(archived.state, { name: 'Finalizado' });
    const restored = restoreArchivedCard(withNewLastCol.state, cDone.card.id);
    assert.equal(restored.ok, true);

    const boardAfter = getActiveBoard(restored.state);
    const restoredCard = boardAfter.cards.find((c) => c.id === cDone.card.id);
    assert.equal(
      restoredCard.columnId,
      boardAfter.columns[boardAfter.columns.length - 1].id,
    );
  });

  it('move cartão para outra coluna inserindo na posição exata quando targetIndex é informado', () => {
    let state = createDefaultState();
    state = addCard(state, { title: 'A', columnId: 'col-todo' }).state;
    state = addCard(state, { title: 'B', columnId: 'col-doing' }).state;
    state = addCard(state, { title: 'C', columnId: 'col-doing' }).state;

    const aId = getActiveBoard(state).cards.find((c) => c.title === 'A').id;
    const moved = moveCard(state, aId, 'col-doing', { targetIndex: 1 });
    assert.equal(moved.ok, true);

    const doingTitles = getActiveBoard(moved.state)
      .cards.filter((c) => c.columnId === 'col-doing')
      .map((c) => c.title);
    assert.deepEqual(doingTitles, ['B', 'A', 'C']);

    const movedToStart = moveCard(moved.state, aId, 'col-todo', {
      targetIndex: 0,
    });
    assert.equal(movedToStart.ok, true);
    const todoTitles = getActiveBoard(movedToStart.state)
      .cards.filter((c) => c.columnId === 'col-todo')
      .map((c) => c.title);
    assert.deepEqual(todoTitles, ['A']);
  });

  it('mantém cor padrão null no cartão novo e permite escolher ou remover cor válida', () => {
    const state = createDefaultState();
    const created = addCard(state, { title: 'Cartão colorido' });
    assert.equal(created.ok, true);
    assert.equal(created.card.color, null);

    const colored = updateCard(created.state, created.card.id, {
      color: 'blue',
    });
    assert.equal(colored.ok, true);
    assert.equal(colored.card.color, 'blue');

    const cleared = updateCard(colored.state, created.card.id, {
      color: null,
    });
    assert.equal(cleared.ok, true);
    assert.equal(cleared.card.color, null);

    const invalid = updateCard(cleared.state, created.card.id, {
      color: 'neon-pink',
    });
    assert.equal(invalid.ok, false);
  });
});

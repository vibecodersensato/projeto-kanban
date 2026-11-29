import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_CARDS_PER_BOARD,
  MAX_TITLE_LENGTH,
  addCard,
  createDefaultState,
  formatDueDateBR,
  getActiveBoard,
  getDueStatus,
  getTodayISO,
  moveCard,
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
});

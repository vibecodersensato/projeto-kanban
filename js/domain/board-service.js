export const MAX_TITLE_LENGTH = 100;
export const MAX_CARDS_PER_BOARD = 500;

export const DEFAULT_COLUMNS = Object.freeze([
  { id: 'col-todo', name: 'A fazer' },
  { id: 'col-doing', name: 'Fazendo' },
  { id: 'col-done', name: 'Feito' },
]);

/**
 * Cria o estado inicial padrão com um quadro e as três colunas iniciais.
 * @returns {object}
 */
export function createDefaultState() {
  return {
    version: 1,
    activeBoardId: 'board-1',
    boards: [
      {
        id: 'board-1',
        name: 'Meu Quadro',
        columns: DEFAULT_COLUMNS.map((col) => ({ ...col })),
        cards: [],
      },
    ],
  };
}

/**
 * Retorna o quadro ativo no estado atual.
 * @param {object} state
 * @returns {object|null}
 */
export function getActiveBoard(state) {
  if (!state || !Array.isArray(state.boards) || state.boards.length === 0) {
    return null;
  }
  return (
    state.boards.find((board) => board.id === state.activeBoardId) ??
    state.boards[0]
  );
}

/**
 * Valida o título do cartão (obrigatório, entre 1 e 100 caracteres após trim).
 * @param {unknown} rawTitle
 * @returns {{ valid: boolean, title?: string, error?: string }}
 */
export function validateCardTitle(rawTitle) {
  if (typeof rawTitle !== 'string') {
    return {
      valid: false,
      error: 'Informe um título para o cartão (1 a 100 caracteres).',
    };
  }

  const trimmed = rawTitle.trim();
  if (trimmed.length === 0) {
    return {
      valid: false,
      error: 'O título do cartão não pode ficar vazio.',
    };
  }

  if (trimmed.length > MAX_TITLE_LENGTH) {
    return {
      valid: false,
      error: `O título pode ter no máximo ${MAX_TITLE_LENGTH} caracteres.`,
    };
  }

  return { valid: true, title: trimmed };
}

/**
 * Verifica se uma string está no formato ISO local YYYY-MM-DD e representa data real.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidISODate(value) {
  if (value === null || value === undefined || value === '') {
    return true;
  }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
}

/**
 * Gera um identificador único para novos cartões.
 * @returns {string}
 */
function generateCardId() {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return `card-${globalThis.crypto.randomUUID()}`;
  }
  return `card-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Adiciona um novo cartão no quadro ativo, validando título, prazo e limite.
 * @param {object} state
 * @param {{ title: string, dueDate?: string|null, columnId?: string|null }} input
 * @returns {{ ok: boolean, state?: object, card?: object, error?: string }}
 */
export function addCard(state, input) {
  const board = getActiveBoard(state);
  if (!board) {
    return { ok: false, error: 'Nenhum quadro ativo encontrado.' };
  }

  if (board.cards.length >= MAX_CARDS_PER_BOARD) {
    return {
      ok: false,
      error: `Limite de ${MAX_CARDS_PER_BOARD} cartões neste quadro atingido.`,
    };
  }

  const titleCheck = validateCardTitle(input?.title);
  if (!titleCheck.valid) {
    return { ok: false, error: titleCheck.error };
  }

  const rawDueDate = input?.dueDate;
  const normalizedDueDate =
    typeof rawDueDate === 'string' && rawDueDate.trim() !== ''
      ? rawDueDate.trim()
      : null;

  if (!isValidISODate(normalizedDueDate)) {
    return {
      ok: false,
      error: 'Informe uma data de prazo válida.',
    };
  }

  const targetColumnId = input?.columnId || board.columns[0]?.id;
  const columnExists = board.columns.some((col) => col.id === targetColumnId);
  if (!columnExists) {
    return {
      ok: false,
      error: 'A coluna selecionada não existe neste quadro.',
    };
  }

  const newCard = {
    id: generateCardId(),
    columnId: targetColumnId,
    title: titleCheck.title,
    dueDate: normalizedDueDate,
  };

  const nextState = {
    ...state,
    boards: state.boards.map((item) =>
      item.id === board.id
        ? { ...item, cards: [...item.cards, newCard] }
        : item,
    ),
  };

  return { ok: true, state: nextState, card: newCard };
}

/**
 * Move um cartão existente para outra coluna do quadro ativo.
 * @param {object} state
 * @param {string} cardId
 * @param {string} targetColumnId
 * @returns {{ ok: boolean, state?: object, error?: string }}
 */
export function moveCard(state, cardId, targetColumnId) {
  const board = getActiveBoard(state);
  if (!board) {
    return { ok: false, error: 'Nenhum quadro ativo encontrado.' };
  }

  const cardIndex = board.cards.findIndex((card) => card.id === cardId);
  if (cardIndex === -1) {
    return { ok: false, error: 'Cartão não encontrado.' };
  }

  const targetExists = board.columns.some((col) => col.id === targetColumnId);
  if (!targetExists) {
    return { ok: false, error: 'Coluna de destino não encontrada.' };
  }

  const currentCard = board.cards[cardIndex];
  if (currentCard.columnId === targetColumnId) {
    return { ok: true, state };
  }

  const updatedCard = { ...currentCard, columnId: targetColumnId };
  const remainingCards = board.cards.filter((card) => card.id !== cardId);
  const nextCards = [...remainingCards, updatedCard];

  const nextState = {
    ...state,
    boards: state.boards.map((item) =>
      item.id === board.id ? { ...item, cards: nextCards } : item,
    ),
  };

  return { ok: true, state: nextState };
}

/**
 * Retorna a data local atual no formato YYYY-MM-DD.
 * @param {Date} [date]
 * @returns {string}
 */
export function getTodayISO(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Calcula o status de prazo de um cartão em relação à data atual e última coluna.
 * @param {object} card
 * @param {string} todayISO
 * @param {string|null|undefined} lastColumnId
 * @returns {'none'|'done'|'overdue'|'due-today'|'scheduled'}
 */
export function getDueStatus(card, todayISO, lastColumnId) {
  if (!card || !card.dueDate) {
    return 'none';
  }

  if (lastColumnId && card.columnId === lastColumnId) {
    return 'done';
  }

  if (card.dueDate < todayISO) {
    return 'overdue';
  }

  if (card.dueDate === todayISO) {
    return 'due-today';
  }

  return 'scheduled';
}

/**
 * Formata uma data ISO YYYY-MM-DD para o padrão brasileiro DD/MM/AAAA.
 * @param {string|null|undefined} isoDate
 * @returns {string}
 */
export function formatDueDateBR(isoDate) {
  if (!isoDate || typeof isoDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return '';
  }
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

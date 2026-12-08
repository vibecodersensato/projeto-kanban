export const MAX_TITLE_LENGTH = 100;
export const MAX_DESCRIPTION_LENGTH = 1000;
export const MAX_TAGS_PER_CARD = 5;
export const MAX_TAG_NAME_LENGTH = 30;
export const MAX_CARDS_PER_BOARD = 500;
export const MAX_BOARDS = 10;
export const MIN_BOARDS = 1;
export const MAX_BOARD_NAME_LENGTH = 50;
export const MAX_COLUMNS_PER_BOARD = 8;
export const MIN_COLUMNS_PER_BOARD = 1;
export const MAX_COLUMN_NAME_LENGTH = 50;

export const TAG_COLORS = Object.freeze([
  'blue',
  'green',
  'amber',
  'red',
  'purple',
]);

export const CARD_COLORS = Object.freeze([
  'blue',
  'green',
  'amber',
  'rose',
  'purple',
  'slate',
]);

function validateCardColor(color) {
  if (color === undefined || color === null || color === '') {
    return { valid: true, color: null };
  }
  if (typeof color === 'string' && CARD_COLORS.includes(color)) {
    return { valid: true, color };
  }
  return { valid: false, error: 'Selecione uma cor de cartão válida.' };
}

export const DEFAULT_COLUMNS = Object.freeze([
  { id: 'col-todo', name: 'A fazer', limit: null },
  { id: 'col-doing', name: 'Fazendo', limit: null },
  { id: 'col-done', name: 'Feito', limit: null },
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
        archivedCards: [],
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

function validateEntityName(rawName, maxLength, label) {
  if (typeof rawName !== 'string') {
    return {
      valid: false,
      error: `Informe um nome para ${label} (1 a ${maxLength} caracteres).`,
    };
  }
  const trimmed = rawName.trim();
  if (trimmed.length === 0) {
    return {
      valid: false,
      error: `O nome d${label} não pode ficar vazio.`,
    };
  }
  if (trimmed.length > maxLength) {
    return {
      valid: false,
      error: `O nome d${label} pode ter no máximo ${maxLength} caracteres.`,
    };
  }
  return { valid: true, name: trimmed };
}

function normalizeColumnLimit(rawLimit) {
  if (rawLimit === null || rawLimit === undefined || rawLimit === '') {
    return { valid: true, limit: null };
  }
  const num = Number(rawLimit);
  if (!Number.isInteger(num) || num < 1) {
    return {
      valid: false,
      error: 'O limite da coluna deve ser um número inteiro maior ou igual a 1.',
    };
  }
  return { valid: true, limit: num };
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
 * Valida a descrição opcional do cartão (até 1.000 caracteres).
 * @param {unknown} rawDescription
 * @returns {{ valid: boolean, description?: string, error?: string }}
 */
export function validateCardDescription(rawDescription) {
  if (rawDescription === null || rawDescription === undefined) {
    return { valid: true, description: '' };
  }
  if (typeof rawDescription !== 'string') {
    return {
      valid: false,
      error: 'A descrição deve ser um texto válido.',
    };
  }

  const normalized = rawDescription.trim().length === 0 ? '' : rawDescription;
  if (normalized.length > MAX_DESCRIPTION_LENGTH) {
    return {
      valid: false,
      error: `A descrição pode ter no máximo ${MAX_DESCRIPTION_LENGTH} caracteres.`,
    };
  }

  return { valid: true, description: normalized };
}

/**
 * Valida e normaliza a lista de etiquetas de um cartão (até 5 etiquetas de 1 a 30 caracteres).
 * @param {unknown} rawTags
 * @returns {{ valid: boolean, tags?: Array<object>, error?: string }}
 */
export function normalizeTags(rawTags) {
  if (rawTags === null || rawTags === undefined) {
    return { valid: true, tags: [] };
  }
  if (!Array.isArray(rawTags)) {
    return { valid: false, error: 'Lista de etiquetas inválida.' };
  }
  if (rawTags.length > MAX_TAGS_PER_CARD) {
    return {
      valid: false,
      error: `Cada cartão pode ter no máximo ${MAX_TAGS_PER_CARD} etiquetas.`,
    };
  }

  const seenNames = new Set();
  const normalized = [];

  for (const item of rawTags) {
    if (!item || typeof item !== 'object') {
      return { valid: false, error: 'Formato de etiqueta inválido.' };
    }
    if (typeof item.name !== 'string') {
      return {
        valid: false,
        error: `O nome da etiqueta deve ter entre 1 e ${MAX_TAG_NAME_LENGTH} caracteres.`,
      };
    }

    const name = item.name.trim();
    if (name.length === 0 || name.length > MAX_TAG_NAME_LENGTH) {
      return {
        valid: false,
        error: `O nome da etiqueta deve ter entre 1 e ${MAX_TAG_NAME_LENGTH} caracteres.`,
      };
    }

    const lowerName = name.toLowerCase();
    if (seenNames.has(lowerName)) {
      return {
        valid: false,
        error: `A etiqueta "${name}" já foi adicionada neste cartão.`,
      };
    }
    seenNames.add(lowerName);

    const color = TAG_COLORS.includes(item.color) ? item.color : TAG_COLORS[0];
    const id =
      typeof item.id === 'string' && item.id.trim() !== ''
        ? item.id
        : generateEntityId('tag');

    normalized.push({ id, name, color });
  }

  return { valid: true, tags: normalized };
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

function generateEntityId(prefix = 'card') {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// --- Gestão de quadros ---

export function selectBoard(state, boardId) {
  if (!state || !Array.isArray(state.boards)) {
    return { ok: false, error: 'Estado inválido.' };
  }
  const exists = state.boards.some((b) => b.id === boardId);
  if (!exists) {
    return { ok: false, error: 'Quadro não encontrado.' };
  }
  return { ok: true, state: { ...state, activeBoardId: boardId } };
}

export function addBoard(state, rawName) {
  if (!state || !Array.isArray(state.boards)) {
    return { ok: false, error: 'Estado inválido.' };
  }
  if (state.boards.length >= MAX_BOARDS) {
    return {
      ok: false,
      error: `Limite de ${MAX_BOARDS} quadros atingido.`,
    };
  }
  const nameCheck = validateEntityName(rawName, MAX_BOARD_NAME_LENGTH, 'o quadro');
  if (!nameCheck.valid) {
    return { ok: false, error: nameCheck.error };
  }

  const newBoard = {
    id: generateEntityId('board'),
    name: nameCheck.name,
    columns: DEFAULT_COLUMNS.map((col) => ({
      ...col,
      id: generateEntityId('col'),
    })),
    cards: [],
    archivedCards: [],
  };

  return {
    ok: true,
    board: newBoard,
    state: {
      ...state,
      activeBoardId: newBoard.id,
      boards: [...state.boards, newBoard],
    },
  };
}

export function renameBoard(state, boardId, rawName) {
  const nameCheck = validateEntityName(rawName, MAX_BOARD_NAME_LENGTH, 'o quadro');
  if (!nameCheck.valid) {
    return { ok: false, error: nameCheck.error };
  }
  const exists = state?.boards?.some((b) => b.id === boardId);
  if (!exists) {
    return { ok: false, error: 'Quadro não encontrado.' };
  }
  return {
    ok: true,
    state: {
      ...state,
      boards: state.boards.map((b) =>
        b.id === boardId ? { ...b, name: nameCheck.name } : b,
      ),
    },
  };
}

export function reorderBoard(state, boardId, direction) {
  const boards = state?.boards ?? [];
  const index = boards.findIndex((b) => b.id === boardId);
  if (index === -1) {
    return { ok: false, error: 'Quadro não encontrado.' };
  }
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= boards.length) {
    return { ok: true, state };
  }
  const nextBoards = [...boards];
  const [moved] = nextBoards.splice(index, 1);
  nextBoards.splice(targetIndex, 0, moved);
  return { ok: true, state: { ...state, boards: nextBoards } };
}

export function deleteBoard(state, boardId) {
  const boards = state?.boards ?? [];
  if (boards.length <= MIN_BOARDS) {
    return {
      ok: false,
      error: 'Não é possível excluir o único quadro restante.',
    };
  }
  if (!boards.some((b) => b.id === boardId)) {
    return { ok: false, error: 'Quadro não encontrado.' };
  }
  const nextBoards = boards.filter((b) => b.id !== boardId);
  const nextActiveId =
    state.activeBoardId === boardId ? nextBoards[0].id : state.activeBoardId;
  return {
    ok: true,
    state: {
      ...state,
      activeBoardId: nextActiveId,
      boards: nextBoards,
    },
  };
}

// --- Gestão de colunas e limites ---

export function addColumn(state, { name, limit = null }) {
  const board = getActiveBoard(state);
  if (!board) {
    return { ok: false, error: 'Nenhum quadro ativo encontrado.' };
  }
  if (board.columns.length >= MAX_COLUMNS_PER_BOARD) {
    return {
      ok: false,
      error: `Limite de ${MAX_COLUMNS_PER_BOARD} colunas por quadro atingido.`,
    };
  }
  const nameCheck = validateEntityName(name, MAX_COLUMN_NAME_LENGTH, 'a coluna');
  if (!nameCheck.valid) {
    return { ok: false, error: nameCheck.error };
  }
  const limitCheck = normalizeColumnLimit(limit);
  if (!limitCheck.valid) {
    return { ok: false, error: limitCheck.error };
  }

  const newCol = {
    id: generateEntityId('col'),
    name: nameCheck.name,
    limit: limitCheck.limit,
  };

  return {
    ok: true,
    column: newCol,
    state: {
      ...state,
      boards: state.boards.map((b) =>
        b.id === board.id ? { ...b, columns: [...b.columns, newCol] } : b,
      ),
    },
  };
}

export function renameColumn(state, columnId, rawName) {
  const board = getActiveBoard(state);
  if (!board) {
    return { ok: false, error: 'Nenhum quadro ativo encontrado.' };
  }
  if (!board.columns.some((c) => c.id === columnId)) {
    return { ok: false, error: 'Coluna não encontrada.' };
  }
  const nameCheck = validateEntityName(rawName, MAX_COLUMN_NAME_LENGTH, 'a coluna');
  if (!nameCheck.valid) {
    return { ok: false, error: nameCheck.error };
  }
  return {
    ok: true,
    state: {
      ...state,
      boards: state.boards.map((b) =>
        b.id === board.id
          ? {
              ...b,
              columns: b.columns.map((c) =>
                c.id === columnId ? { ...c, name: nameCheck.name } : c,
              ),
            }
          : b,
      ),
    },
  };
}

export function setColumnLimit(state, columnId, rawLimit) {
  const board = getActiveBoard(state);
  if (!board) {
    return { ok: false, error: 'Nenhum quadro ativo encontrado.' };
  }
  if (!board.columns.some((c) => c.id === columnId)) {
    return { ok: false, error: 'Coluna não encontrada.' };
  }
  const limitCheck = normalizeColumnLimit(rawLimit);
  if (!limitCheck.valid) {
    return { ok: false, error: limitCheck.error };
  }
  return {
    ok: true,
    state: {
      ...state,
      boards: state.boards.map((b) =>
        b.id === board.id
          ? {
              ...b,
              columns: b.columns.map((c) =>
                c.id === columnId ? { ...c, limit: limitCheck.limit } : c,
              ),
            }
          : b,
      ),
    },
  };
}

export function reorderColumn(state, columnId, direction) {
  const board = getActiveBoard(state);
  if (!board) {
    return { ok: false, error: 'Nenhum quadro ativo encontrado.' };
  }
  const index = board.columns.findIndex((c) => c.id === columnId);
  if (index === -1) {
    return { ok: false, error: 'Coluna não encontrada.' };
  }
  const isBack = direction === 'left' || direction === 'up';
  const targetIndex = isBack ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= board.columns.length) {
    return { ok: true, state };
  }
  const nextCols = [...board.columns];
  const [moved] = nextCols.splice(index, 1);
  nextCols.splice(targetIndex, 0, moved);
  return {
    ok: true,
    state: {
      ...state,
      boards: state.boards.map((b) =>
        b.id === board.id ? { ...b, columns: nextCols } : b,
      ),
    },
  };
}

export function deleteColumn(state, columnId, { moveToColumnId = null } = {}) {
  const board = getActiveBoard(state);
  if (!board) {
    return { ok: false, error: 'Nenhum quadro ativo encontrado.' };
  }
  if (board.columns.length <= MIN_COLUMNS_PER_BOARD) {
    return {
      ok: false,
      error: 'O quadro precisa ter pelo menos 1 coluna.',
    };
  }
  if (!board.columns.some((c) => c.id === columnId)) {
    return { ok: false, error: 'Coluna não encontrada.' };
  }
  if (
    moveToColumnId &&
    (moveToColumnId === columnId ||
      !board.columns.some((c) => c.id === moveToColumnId))
  ) {
    return { ok: false, error: 'Coluna de destino inválida.' };
  }

  const nextCols = board.columns.filter((c) => c.id !== columnId);
  const nextCards = moveToColumnId
    ? board.cards.map((card) =>
        card.columnId === columnId ? { ...card, columnId: moveToColumnId } : card,
      )
    : board.cards.filter((card) => card.columnId !== columnId);

  return {
    ok: true,
    state: {
      ...state,
      boards: state.boards.map((b) =>
        b.id === board.id ? { ...b, columns: nextCols, cards: nextCards } : b,
      ),
    },
  };
}

// --- Cartões, prazos, arquivamento e filtros ---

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

  const descCheck = validateCardDescription(input?.description);
  if (!descCheck.valid) {
    return { ok: false, error: descCheck.error };
  }

  const tagsCheck = normalizeTags(input?.tags);
  if (!tagsCheck.valid) {
    return { ok: false, error: tagsCheck.error };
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

  const colorCheck = validateCardColor(input?.color);
  if (!colorCheck.valid) {
    return {
      ok: false,
      error: colorCheck.error,
    };
  }

  const newCard = {
    id: generateEntityId('card'),
    columnId: targetColumnId,
    title: titleCheck.title,
    description: descCheck.description,
    dueDate: normalizedDueDate,
    color: colorCheck.color,
    tags: tagsCheck.tags,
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

export function updateCard(state, cardId, updates) {
  const board = getActiveBoard(state);
  if (!board) {
    return { ok: false, error: 'Nenhum quadro ativo encontrado.' };
  }

  const existingCard = board.cards.find((card) => card.id === cardId);
  if (!existingCard) {
    return { ok: false, error: 'Cartão não encontrado.' };
  }

  const nextTitleInput =
    updates?.title !== undefined ? updates.title : existingCard.title;
  const titleCheck = validateCardTitle(nextTitleInput);
  if (!titleCheck.valid) {
    return { ok: false, error: titleCheck.error };
  }

  const nextDescInput =
    updates?.description !== undefined
      ? updates.description
      : existingCard.description ?? '';
  const descCheck = validateCardDescription(nextDescInput);
  if (!descCheck.valid) {
    return { ok: false, error: descCheck.error };
  }

  const nextTagsInput =
    updates?.tags !== undefined ? updates.tags : existingCard.tags ?? [];
  const tagsCheck = normalizeTags(nextTagsInput);
  if (!tagsCheck.valid) {
    return { ok: false, error: tagsCheck.error };
  }

  let normalizedDueDate = existingCard.dueDate ?? null;
  if (updates?.dueDate !== undefined) {
    const rawDue = updates.dueDate;
    normalizedDueDate =
      typeof rawDue === 'string' && rawDue.trim() !== '' ? rawDue.trim() : null;
    if (!isValidISODate(normalizedDueDate)) {
      return { ok: false, error: 'Informe uma data de prazo válida.' };
    }
  }

  const targetColumnId =
    updates?.columnId !== undefined ? updates.columnId : existingCard.columnId;
  const columnExists = board.columns.some((col) => col.id === targetColumnId);
  if (!columnExists) {
    return { ok: false, error: 'A coluna selecionada não existe neste quadro.' };
  }

  const nextColorInput =
    updates?.color !== undefined ? updates.color : existingCard.color ?? null;
  const colorCheck = validateCardColor(nextColorInput);
  if (!colorCheck.valid) {
    return { ok: false, error: colorCheck.error };
  }

  const updatedCard = {
    ...existingCard,
    title: titleCheck.title,
    description: descCheck.description,
    dueDate: normalizedDueDate,
    columnId: targetColumnId,
    color: colorCheck.color,
    tags: tagsCheck.tags,
  };

  const nextState = {
    ...state,
    boards: state.boards.map((item) =>
      item.id === board.id
        ? {
            ...item,
            cards: item.cards.map((card) =>
              card.id === cardId ? updatedCard : card,
            ),
          }
        : item,
    ),
  };

  return { ok: true, state: nextState, card: updatedCard };
}

export function deleteCard(state, cardId) {
  const board = getActiveBoard(state);
  if (!board) {
    return { ok: false, error: 'Nenhum quadro ativo encontrado.' };
  }

  const exists = board.cards.some((card) => card.id === cardId);
  if (!exists) {
    return { ok: false, error: 'Cartão não encontrado.' };
  }

  const nextState = {
    ...state,
    boards: state.boards.map((item) =>
      item.id === board.id
        ? {
            ...item,
            cards: item.cards.filter((card) => card.id !== cardId),
          }
        : item,
    ),
  };

  return { ok: true, state: nextState };
}

export function moveCard(state, cardId, targetColumnId, options = {}) {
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

  let nextCards;
  if (typeof options.targetIndex === 'number' && Number.isFinite(options.targetIndex)) {
    const targetColumnCards = remainingCards.filter(
      (card) => card.columnId === targetColumnId,
    );
    const insertIndex = Math.max(
      0,
      Math.min(targetColumnCards.length, Math.trunc(options.targetIndex)),
    );
    const reorderedTarget = [...targetColumnCards];
    reorderedTarget.splice(insertIndex, 0, updatedCard);

    if (targetColumnCards.length === 0) {
      nextCards = [...remainingCards, updatedCard];
    } else {
      let cursor = 0;
      nextCards = [];
      let insertedTrailing = false;
      for (const card of remainingCards) {
        if (card.columnId === targetColumnId) {
          if (cursor === 0) {
            nextCards.push(...reorderedTarget);
            insertedTrailing = true;
          }
          cursor += 1;
        } else {
          nextCards.push(card);
        }
      }
      if (!insertedTrailing) {
        nextCards.push(...reorderedTarget);
      }
    }
  } else {
    nextCards = [...remainingCards, updatedCard];
  }

  const nextState = {
    ...state,
    boards: state.boards.map((item) =>
      item.id === board.id ? { ...item, cards: nextCards } : item,
    ),
  };

  return { ok: true, state: nextState };
}

export function reorderCard(state, cardId, options = {}) {
  const board = getActiveBoard(state);
  if (!board) {
    return { ok: false, error: 'Nenhum quadro ativo encontrado.' };
  }

  const targetCard = board.cards.find((card) => card.id === cardId);
  if (!targetCard) {
    return { ok: false, error: 'Cartão não encontrado.' };
  }

  const columnCards = board.cards.filter(
    (card) => card.columnId === targetCard.columnId,
  );
  const currentIndex = columnCards.findIndex((card) => card.id === cardId);

  let nextIndex = currentIndex;
  if (options.direction === 'up') {
    nextIndex = currentIndex - 1;
  } else if (options.direction === 'down') {
    nextIndex = currentIndex + 1;
  } else if (typeof options.targetIndex === 'number') {
    nextIndex = Math.max(
      0,
      Math.min(columnCards.length - 1, Math.trunc(options.targetIndex)),
    );
  }

  if (
    nextIndex < 0 ||
    nextIndex >= columnCards.length ||
    nextIndex === currentIndex
  ) {
    return { ok: true, state };
  }

  const reorderedColumnCards = [...columnCards];
  const [moved] = reorderedColumnCards.splice(currentIndex, 1);
  reorderedColumnCards.splice(nextIndex, 0, moved);

  let colCursor = 0;
  const nextCards = board.cards.map((card) =>
    card.columnId === targetCard.columnId
      ? reorderedColumnCards[colCursor++]
      : card,
  );

  const nextState = {
    ...state,
    boards: state.boards.map((item) =>
      item.id === board.id ? { ...item, cards: nextCards } : item,
    ),
  };

  return { ok: true, state: nextState };
}

export function archiveCard(state, cardId) {
  const board = getActiveBoard(state);
  if (!board) {
    return { ok: false, error: 'Nenhum quadro ativo encontrado.' };
  }
  const lastColumnId = board.columns[board.columns.length - 1]?.id ?? null;
  const card = board.cards.find((c) => c.id === cardId);
  if (!card) {
    return { ok: false, error: 'Cartão não encontrado.' };
  }
  if (card.columnId !== lastColumnId) {
    return {
      ok: false,
      error: 'Apenas cartões da última coluna podem ser arquivados.',
    };
  }

  const archivedEntry = {
    ...card,
    archivedAt: getTodayISO(),
  };
  const existingArchived = Array.isArray(board.archivedCards)
    ? board.archivedCards
    : [];

  return {
    ok: true,
    state: {
      ...state,
      boards: state.boards.map((b) =>
        b.id === board.id
          ? {
              ...b,
              cards: b.cards.filter((c) => c.id !== cardId),
              archivedCards: [archivedEntry, ...existingArchived],
            }
          : b,
      ),
    },
  };
}

export function restoreArchivedCard(state, cardId) {
  const board = getActiveBoard(state);
  if (!board) {
    return { ok: false, error: 'Nenhum quadro ativo encontrado.' };
  }
  const archivedList = Array.isArray(board.archivedCards)
    ? board.archivedCards
    : [];
  const target = archivedList.find((c) => c.id === cardId);
  if (!target) {
    return { ok: false, error: 'Cartão arquivado não encontrado.' };
  }
  if (board.cards.length >= MAX_CARDS_PER_BOARD) {
    return {
      ok: false,
      error: `Limite de ${MAX_CARDS_PER_BOARD} cartões ativos atingido.`,
    };
  }

  const lastColumnId = board.columns[board.columns.length - 1]?.id;
  const restoredCard = {
    id: target.id,
    columnId: lastColumnId,
    title: target.title,
    description: target.description ?? '',
    dueDate: target.dueDate ?? null,
    tags: Array.isArray(target.tags) ? target.tags : [],
  };

  return {
    ok: true,
    state: {
      ...state,
      boards: state.boards.map((b) =>
        b.id === board.id
          ? {
              ...b,
              cards: [...b.cards, restoredCard],
              archivedCards: archivedList.filter((c) => c.id !== cardId),
            }
          : b,
      ),
    },
  };
}

export function filterCards(cards, criteria = {}) {
  if (!Array.isArray(cards)) {
    return [];
  }

  const query =
    typeof criteria?.query === 'string'
      ? criteria.query.trim().toLowerCase()
      : '';
  const tagName =
    typeof criteria?.tagName === 'string'
      ? criteria.tagName.trim().toLowerCase()
      : '';

  if (!query && !tagName) {
    return cards;
  }

  return cards.filter((card) => {
    if (query) {
      const titleMatch = (card.title ?? '').toLowerCase().includes(query);
      const descMatch = (card.description ?? '').toLowerCase().includes(query);
      if (!titleMatch && !descMatch) {
        return false;
      }
    }

    if (tagName) {
      const tags = Array.isArray(card.tags) ? card.tags : [];
      const hasTag = tags.some(
        (tag) => (tag.name ?? '').toLowerCase() === tagName,
      );
      if (!hasTag) {
        return false;
      }
    }

    return true;
  });
}

export function getBoardTags(board) {
  if (!board || !Array.isArray(board.cards)) {
    return [];
  }

  const map = new Map();
  for (const card of board.cards) {
    if (!Array.isArray(card.tags)) {
      continue;
    }
    for (const tag of card.tags) {
      if (!tag || typeof tag.name !== 'string') {
        continue;
      }
      const key = tag.name.trim().toLowerCase();
      if (key && !map.has(key)) {
        map.set(key, {
          name: tag.name.trim(),
          color: TAG_COLORS.includes(tag.color) ? tag.color : TAG_COLORS[0],
        });
      }
    }
  }

  return [...map.values()].sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }),
  );
}

export function getBoardDueSummary(board, todayISO) {
  if (!board || !Array.isArray(board.cards) || !Array.isArray(board.columns)) {
    return { overdueCount: 0, dueTodayCount: 0 };
  }
  const lastColumnId = board.columns[board.columns.length - 1]?.id ?? null;
  let overdueCount = 0;
  let dueTodayCount = 0;

  for (const card of board.cards) {
    const status = getDueStatus(card, todayISO, lastColumnId);
    if (status === 'overdue') {
      overdueCount += 1;
    } else if (status === 'due-today') {
      dueTodayCount += 1;
    }
  }

  return { overdueCount, dueTodayCount };
}

export function getTodayISO(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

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

export function formatDueDateBR(isoDate) {
  if (
    !isoDate ||
    typeof isoDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)
  ) {
    return '';
  }
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

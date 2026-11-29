export const MAX_TITLE_LENGTH = 100;
export const MAX_DESCRIPTION_LENGTH = 1000;
export const MAX_TAGS_PER_CARD = 5;
export const MAX_TAG_NAME_LENGTH = 30;
export const MAX_CARDS_PER_BOARD = 500;

export const TAG_COLORS = Object.freeze([
  'blue',
  'green',
  'amber',
  'red',
  'purple',
]);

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

/**
 * Gera um identificador único para entidades do quadro.
 * @param {string} prefix
 * @returns {string}
 */
function generateEntityId(prefix = 'card') {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Adiciona um novo cartão no quadro ativo, validando título, prazo e limite.
 * @param {object} state
 * @param {{ title: string, description?: string, dueDate?: string|null, columnId?: string|null, tags?: Array<object> }} input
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

  const newCard = {
    id: generateEntityId('card'),
    columnId: targetColumnId,
    title: titleCheck.title,
    description: descCheck.description,
    dueDate: normalizedDueDate,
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

/**
 * Atualiza os dados de um cartão existente no quadro ativo.
 * @param {object} state
 * @param {string} cardId
 * @param {{ title?: string, description?: string, dueDate?: string|null, columnId?: string, tags?: Array<object> }} updates
 * @returns {{ ok: boolean, state?: object, card?: object, error?: string }}
 */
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

  const updatedCard = {
    ...existingCard,
    title: titleCheck.title,
    description: descCheck.description,
    dueDate: normalizedDueDate,
    columnId: targetColumnId,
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

/**
 * Exclui um cartão do quadro ativo.
 * @param {object} state
 * @param {string} cardId
 * @returns {{ ok: boolean, state?: object, error?: string }}
 */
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
 * Reordena um cartão dentro da mesma coluna por direção ('up'|'down') ou índice alvo.
 * @param {object} state
 * @param {string} cardId
 * @param {{ direction?: 'up'|'down', targetIndex?: number }} options
 * @returns {{ ok: boolean, state?: object, error?: string }}
 */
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

/**
 * Filtra cartões por texto (título ou descrição) e/ou por nome de etiqueta.
 * @param {Array<object>} cards
 * @param {{ query?: string, tagName?: string }} [criteria]
 * @returns {Array<object>}
 */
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

/**
 * Lista etiquetas únicas usadas nos cartões do quadro ativo, ordenadas pelo nome.
 * @param {object|null} board
 * @returns {Array<{ name: string, color: string }>}
 */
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

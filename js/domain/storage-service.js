import {
  CARD_COLORS,
  MAX_BOARDS,
  MAX_COLUMNS_PER_BOARD,
  MAX_DESCRIPTION_LENGTH,
  MAX_TAGS_PER_CARD,
  MAX_TAG_NAME_LENGTH,
  TAG_COLORS,
  createDefaultState,
  isValidISODate,
} from './board-service.js';

export const STORAGE_KEY = 'quadro-vivo:state:v1';
export const THEME_STORAGE_KEY = 'quadro-vivo:theme';

function isValidTag(tag) {
  return (
    tag &&
    typeof tag === 'object' &&
    typeof tag.id === 'string' &&
    typeof tag.name === 'string' &&
    tag.name.trim().length > 0 &&
    tag.name.trim().length <= MAX_TAG_NAME_LENGTH &&
    TAG_COLORS.includes(tag.color)
  );
}

function isValidCardShape(card, columnIds = null) {
  if (
    !card ||
    typeof card !== 'object' ||
    typeof card.id !== 'string' ||
    typeof card.columnId !== 'string' ||
    (columnIds && !columnIds.has(card.columnId)) ||
    typeof card.title !== 'string' ||
    card.title.trim().length === 0 ||
    !(
      card.dueDate === null ||
      card.dueDate === undefined ||
      (typeof card.dueDate === 'string' && isValidISODate(card.dueDate))
    )
  ) {
    return false;
  }

  if (
    card.description !== undefined &&
    (typeof card.description !== 'string' ||
      card.description.length > MAX_DESCRIPTION_LENGTH)
  ) {
    return false;
  }

  if (
    card.color !== undefined &&
    card.color !== null &&
    (typeof card.color !== 'string' || !CARD_COLORS.includes(card.color))
  ) {
    return false;
  }

  if (
    card.tags !== undefined &&
    (!Array.isArray(card.tags) ||
      card.tags.length > MAX_TAGS_PER_CARD ||
      !card.tags.every(isValidTag))
  ) {
    return false;
  }

  return true;
}

/**
 * Valida se o objeto carregado corresponde à estrutura esperada do estado v1.
 * @param {unknown} candidate
 * @returns {boolean}
 */
export function isValidState(candidate) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return false;
  }

  if (candidate.version !== 1 || typeof candidate.activeBoardId !== 'string') {
    return false;
  }

  if (
    !Array.isArray(candidate.boards) ||
    candidate.boards.length === 0 ||
    candidate.boards.length > MAX_BOARDS
  ) {
    return false;
  }

  const hasActiveBoard = candidate.boards.some(
    (board) => board && board.id === candidate.activeBoardId,
  );
  if (!hasActiveBoard) {
    return false;
  }

  return candidate.boards.every((board) => {
    if (
      !board ||
      typeof board.id !== 'string' ||
      typeof board.name !== 'string' ||
      board.name.trim().length === 0 ||
      !Array.isArray(board.columns) ||
      board.columns.length === 0 ||
      board.columns.length > MAX_COLUMNS_PER_BOARD ||
      !Array.isArray(board.cards)
    ) {
      return false;
    }

    const columnIds = new Set();
    for (const col of board.columns) {
      if (!col || typeof col.id !== 'string' || typeof col.name !== 'string') {
        return false;
      }
      if (
        col.limit !== undefined &&
        col.limit !== null &&
        (!Number.isInteger(col.limit) || col.limit < 1)
      ) {
        return false;
      }
      columnIds.add(col.id);
    }

    if (!board.cards.every((card) => isValidCardShape(card, columnIds))) {
      return false;
    }

    if (
      board.archivedCards !== undefined &&
      (!Array.isArray(board.archivedCards) ||
        !board.archivedCards.every((card) => isValidCardShape(card, null)))
    ) {
      return false;
    }

    return true;
  });
}

function normalizeCard(card) {
  return {
    ...card,
    description: typeof card.description === 'string' ? card.description : '',
    dueDate: card.dueDate ?? null,
    color: CARD_COLORS.includes(card.color) ? card.color : null,
    tags: Array.isArray(card.tags) ? card.tags : [],
  };
}

export function normalizeLoadedState(state) {
  return {
    ...state,
    boards: state.boards.map((board) => ({
      ...board,
      columns: board.columns.map((col) => ({
        ...col,
        limit: col.limit ?? null,
      })),
      cards: board.cards.map(normalizeCard),
      archivedCards: Array.isArray(board.archivedCards)
        ? board.archivedCards.map(normalizeCard)
        : [],
    })),
  };
}

/**
 * Carrega e valida o estado salvo em armazenamento local, com fallback seguro.
 * @param {Storage|null|undefined} storage
 * @param {string} [key]
 * @returns {{ ok: boolean, state: object, recovered: boolean, error: string|null }}
 */
export function loadState(storage, key = STORAGE_KEY) {
  if (!storage || typeof storage.getItem !== 'function') {
    return {
      ok: false,
      state: createDefaultState(),
      recovered: false,
      error:
        'Não foi possível acessar o armazenamento local do navegador. As alterações não serão mantidas ao fechar a página.',
    };
  }

  let raw = null;
  try {
    raw = storage.getItem(key);
  } catch {
    return {
      ok: false,
      state: createDefaultState(),
      recovered: false,
      error:
        'O armazenamento local está bloqueado neste navegador. As alterações não serão mantidas ao fechar a página.',
    };
  }

  if (raw === null || raw === undefined || raw === '') {
    return {
      ok: true,
      state: createDefaultState(),
      recovered: false,
      error: null,
    };
  }

  try {
    const parsed = JSON.parse(raw);
    if (!isValidState(parsed)) {
      return {
        ok: false,
        state: createDefaultState(),
        recovered: true,
        error:
          'Os dados salvos estavam inválidos ou corrompidos. O quadro inicial foi restaurado.',
      };
    }

    return {
      ok: true,
      state: normalizeLoadedState(parsed),
      recovered: false,
      error: null,
    };
  } catch {
    return {
      ok: false,
      state: createDefaultState(),
      recovered: true,
      error:
        'Os dados salvos estavam corrompidos e não puderam ser lidos. O quadro inicial foi restaurado.',
    };
  }
}

/**
 * Persiste o estado no armazenamento local, retornando erro explícito em caso de falha.
 * @param {Storage|null|undefined} storage
 * @param {string} key
 * @param {object} state
 * @returns {{ ok: boolean, error: string|null }}
 */
export function saveState(storage, key = STORAGE_KEY, state) {
  if (!storage || typeof storage.setItem !== 'function') {
    return {
      ok: false,
      error:
        'Não foi possível salvar porque o armazenamento local não está disponível.',
    };
  }

  if (!isValidState(state)) {
    return {
      ok: false,
      error: 'Não foi possível salvar: estado do quadro inválido.',
    };
  }

  try {
    storage.setItem(key, JSON.stringify(state));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error:
        'Não foi possível salvar suas alterações no navegador. Libere espaço ou verifique as permissões de armazenamento.',
    };
  }
}

/**
 * Serializa o estado completo em JSON formatado para cópia de segurança.
 * @param {object} state
 * @returns {{ ok: boolean, json?: string, error?: string }}
 */
export function exportBackupJSON(state) {
  if (!isValidState(state)) {
    return {
      ok: false,
      error: 'Não foi possível gerar a cópia de segurança: estado inválido.',
    };
  }
  return {
    ok: true,
    json: JSON.stringify(normalizeLoadedState(state), null, 2),
  };
}

/**
 * Lê e valida um arquivo JSON de cópia de segurança antes de substituir o estado atual.
 * @param {string} rawJson
 * @returns {{ ok: boolean, state: object|null, error: string|null }}
 */
export function parseAndValidateBackup(rawJson) {
  if (typeof rawJson !== 'string' || rawJson.trim() === '') {
    return {
      ok: false,
      state: null,
      error: 'O arquivo selecionado está vazio ou não é um JSON válido.',
    };
  }

  try {
    const parsed = JSON.parse(rawJson);
    if (!isValidState(parsed)) {
      return {
        ok: false,
        state: null,
        error:
          'Este arquivo não é uma cópia de segurança válida do Quadro Vivo. Seus dados atuais foram mantidos.',
      };
    }
    return {
      ok: true,
      state: normalizeLoadedState(parsed),
      error: null,
    };
  } catch {
    return {
      ok: false,
      state: null,
      error:
        'Não foi possível ler o arquivo selecionado. Verifique se é um arquivo .json válido.',
    };
  }
}

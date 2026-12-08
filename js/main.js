import {
  CARD_COLORS,
  MAX_DESCRIPTION_LENGTH,
  MAX_TAGS_PER_CARD,
  MAX_TAG_NAME_LENGTH,
  MAX_TITLE_LENGTH,
  TAG_COLORS,
  addBoard,
  addCard,
  addColumn,
  archiveCard,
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
} from './domain/board-service.js';
import {
  STORAGE_KEY,
  exportBackupJSON,
  loadState,
  parseAndValidateBackup,
  saveState,
} from './domain/storage-service.js';
import { renderBoard } from './ui/board-view.js';
import {
  renderArchiveList,
  renderBoardsList,
  renderColumnsList,
} from './ui/modals-view.js';
import { initTheme } from './ui/theme-service.js';

const TAG_COLOR_LABELS = Object.freeze({
  blue: 'Azul',
  green: 'Verde',
  amber: 'Amarelo',
  red: 'Vermelho',
  purple: 'Roxo',
});

const CARD_COLOR_LABELS = Object.freeze({
  default: 'Padrão (sem cor)',
  blue: 'Azul',
  green: 'Verde',
  amber: 'Âmbar',
  rose: 'Rosa',
  purple: 'Roxo',
  slate: 'Cinza',
});

const elements = {
  subtitle: document.getElementById('board-subtitle'),
  headerBoardSelect: document.getElementById('header-board-select'),
  navBoardBtn: document.getElementById('nav-board-btn'),
  manageBoardsBtn: document.getElementById('manage-boards-btn'),
  manageColumnsBtn: document.getElementById('manage-columns-btn'),
  archiveBtn: document.getElementById('archive-btn'),
  helpBtn: document.getElementById('help-btn'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  newCardBtn: document.getElementById('new-card-btn'),
  searchInput: document.getElementById('search-input'),
  tagFilterSelect: document.getElementById('tag-filter-select'),
  tagFilterPills: document.getElementById('tag-filter-pills'),
  columnViewPills: document.getElementById('column-view-pills'),
  summaryOverdueText: document.getElementById('summary-overdue-text'),
  summaryTodayText: document.getElementById('summary-today-text'),
  clearFiltersBtn: document.getElementById('clear-filters-btn'),
  reorderPausedHint: document.getElementById('reorder-paused-hint'),
  filterEmptyBanner: document.getElementById('filter-empty-banner'),
  emptyClearFiltersBtn: document.getElementById('empty-clear-filters-btn'),
  globalAlert: document.getElementById('global-alert'),
  globalAlertText: document.getElementById('global-alert-text'),
  globalAlertClose: document.getElementById('global-alert-close'),
  mobileTabs: document.getElementById('mobile-tabs-list'),
  boardColumns: document.getElementById('board-columns'),
  toastNotification: document.getElementById('toast-notification'),
  toastMessage: document.getElementById('toast-message'),
  bottomNavBtns: Array.from(document.querySelectorAll('[data-bottom-nav]')),
  cardDialog: document.getElementById('card-dialog'),
  cardForm: document.getElementById('card-form'),
  cardFormError: document.getElementById('card-form-error'),
  cardTitleInput: document.getElementById('card-title-input'),
  cardTitleCounter: document.getElementById('card-title-counter'),
  cardColumnSelect: document.getElementById('card-column-select'),
  cardDueInput: document.getElementById('card-due-input'),
  cardDialogClose: document.getElementById('card-dialog-close'),
  cardCancelBtn: document.getElementById('card-cancel-btn'),
  editCardDialog: document.getElementById('edit-card-dialog'),
  editCardForm: document.getElementById('edit-card-form'),
  editCardOverdueBanner: document.getElementById('edit-card-overdue-banner'),
  editCardOverdueText: document.getElementById('edit-card-overdue-text'),
  completeCardBtn: document.getElementById('complete-card-btn'),
  editCardError: document.getElementById('edit-card-error'),
  editCardTitleInput: document.getElementById('edit-card-title-input'),
  editCardTitleCounter: document.getElementById('edit-card-title-counter'),
  editCardDescInput: document.getElementById('edit-card-desc-input'),
  editCardDescCounter: document.getElementById('edit-card-desc-counter'),
  editCardColumnSelect: document.getElementById('edit-card-column-select'),
  editCardDueInput: document.getElementById('edit-card-due-input'),
  cardColorPicker: document.getElementById('card-color-picker'),
  editTagsList: document.getElementById('edit-tags-list'),
  quickTagsSection: document.getElementById('quick-tags-section'),
  quickTagsList: document.getElementById('quick-tags-list'),
  newTagNameInput: document.getElementById('new-tag-name-input'),
  tagColorPicker: document.getElementById('tag-color-picker'),
  addTagBtn: document.getElementById('add-tag-btn'),
  tagHelperText: document.getElementById('tag-helper-text'),
  editCardCloseBtn: document.getElementById('edit-card-close-btn'),
  editCardCancelBtn: document.getElementById('edit-card-cancel-btn'),
  deleteCardBtn: document.getElementById('delete-card-btn'),
  archiveCardBtn: document.getElementById('archive-card-btn'),
  confirmDeleteDialog: document.getElementById('confirm-delete-dialog'),
  confirmDeleteMessage: document.getElementById('confirm-delete-message'),
  confirmDeleteCancelBtn: document.getElementById('confirm-delete-cancel-btn'),
  confirmDeleteOkBtn: document.getElementById('confirm-delete-ok-btn'),
  boardsDialog: document.getElementById('boards-dialog'),
  boardsCloseBtn: document.getElementById('boards-close-btn'),
  boardsError: document.getElementById('boards-error'),
  newBoardForm: document.getElementById('new-board-form'),
  newBoardNameInput: document.getElementById('new-board-name-input'),
  boardsList: document.getElementById('boards-list'),
  exportBackupBtn: document.getElementById('export-backup-btn'),
  importBackupInput: document.getElementById('import-backup-input'),
  backupFeedback: document.getElementById('backup-feedback'),
  confirmRestoreDialog: document.getElementById('confirm-restore-dialog'),
  confirmRestoreCancelBtn: document.getElementById('confirm-restore-cancel-btn'),
  confirmRestoreOkBtn: document.getElementById('confirm-restore-ok-btn'),
  columnsDialog: document.getElementById('columns-dialog'),
  columnsCloseBtn: document.getElementById('columns-close-btn'),
  columnsError: document.getElementById('columns-error'),
  newColumnForm: document.getElementById('new-column-form'),
  newColumnNameInput: document.getElementById('new-column-name-input'),
  newColumnLimitInput: document.getElementById('new-column-limit-input'),
  columnsList: document.getElementById('columns-list'),
  columnDeletePanel: document.getElementById('column-delete-panel'),
  columnDeletePrompt: document.getElementById('column-delete-prompt'),
  columnDeleteTargetSelect: document.getElementById('column-delete-target-select'),
  columnDeleteCancelBtn: document.getElementById('column-delete-cancel-btn'),
  columnDeleteConfirmBtn: document.getElementById('column-delete-confirm-btn'),
  archiveDialog: document.getElementById('archive-dialog'),
  archiveCloseBtn: document.getElementById('archive-close-btn'),
  archiveList: document.getElementById('archive-list'),
  helpDialog: document.getElementById('help-dialog'),
  helpCloseBtn: document.getElementById('help-close-btn'),
};

function getSafeLocalStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const storage = getSafeLocalStorage();
const initialLoad = loadState(storage, STORAGE_KEY);
let appState = initialLoad.state;
let activeMobileColumnId =
  getActiveBoard(appState)?.columns[0]?.id ?? 'col-todo';
let activeViewColumnId = null;
let toastTimerId = null;
let filterQuery = '';
let filterTagName = '';
let editingCardId = null;
let draftTags = [];
let selectedTagColor = TAG_COLORS[0];
let selectedCardColor = null;
let pendingRestoreState = null;
let pendingDeleteColumnId = null;
let pendingDeleteAction = null;

function showToast(message) {
  if (!elements.toastNotification || !elements.toastMessage) {
    return;
  }
  elements.toastMessage.textContent = message;
  elements.toastNotification.hidden = false;
  if (toastTimerId) {
    clearTimeout(toastTimerId);
  }
  toastTimerId = setTimeout(() => {
    elements.toastNotification.hidden = true;
  }, 3500);
}

function showGlobalAlert(message) {
  if (!message) {
    elements.globalAlert.hidden = true;
    elements.globalAlertText.textContent = '';
    return;
  }
  elements.globalAlertText.textContent = message;
  elements.globalAlert.hidden = false;
}

function showDialogError(targetEl, message) {
  if (!message) {
    targetEl.hidden = true;
    targetEl.textContent = '';
    return;
  }
  targetEl.textContent = message;
  targetEl.hidden = false;
}

function updateCounter(inputEl, counterEl, maxLength, useTrim = true) {
  const length = useTrim ? inputEl.value.trim().length : inputEl.value.length;
  const remaining = maxLength - length;
  if (remaining >= 0) {
    counterEl.textContent = `${remaining} caracteres restantes`;
    counterEl.classList.remove('is-error');
  } else {
    counterEl.textContent = `Excedeu em ${Math.abs(remaining)} caractere(s) o limite de ${maxLength}`;
    counterEl.classList.add('is-error');
  }
}

function populateColumnSelect(selectEl, selectedColumnId) {
  const board = getActiveBoard(appState);
  selectEl.innerHTML = '';
  if (!board) {
    return;
  }
  for (const col of board.columns) {
    const option = document.createElement('option');
    option.value = col.id;
    option.textContent = col.name;
    option.selected = col.id === selectedColumnId;
    selectEl.appendChild(option);
  }
}

function openDialog(dialogEl) {
  if (typeof dialogEl.showModal === 'function') {
    dialogEl.showModal();
  } else {
    dialogEl.setAttribute('open', '');
  }
}

function closeDialog(dialogEl) {
  if (typeof dialogEl.close === 'function') {
    dialogEl.close();
  } else {
    dialogEl.removeAttribute('open');
  }
}

function openNewCardModal(defaultColumnId = null) {
  const board = getActiveBoard(appState);
  const targetCol = defaultColumnId || board?.columns[0]?.id || 'col-todo';

  elements.cardForm.reset();
  populateColumnSelect(elements.cardColumnSelect, targetCol);
  showDialogError(elements.cardFormError, null);
  updateCounter(
    elements.cardTitleInput,
    elements.cardTitleCounter,
    MAX_TITLE_LENGTH,
  );
  openDialog(elements.cardDialog);
  elements.cardTitleInput.focus();
}

function renderTagColorPicker() {
  elements.tagColorPicker.innerHTML = '';
  for (const color of TAG_COLORS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tag-color-swatch tag-color-swatch--${color}`;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(color === selectedTagColor));
    btn.setAttribute('aria-label', `Cor ${TAG_COLOR_LABELS[color]}`);
    btn.title = TAG_COLOR_LABELS[color];
    btn.addEventListener('click', () => {
      selectedTagColor = color;
      renderTagColorPicker();
    });
    elements.tagColorPicker.appendChild(btn);
  }
}

function renderCardColorPicker() {
  if (!elements.cardColorPicker) {
    return;
  }
  elements.cardColorPicker.innerHTML = '';
  const options = [null, ...CARD_COLORS];

  for (const color of options) {
    const key = color ?? 'default';
    const label = CARD_COLOR_LABELS[key] ?? key;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `card-color-swatch card-color-swatch--${key}`;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(color === selectedCardColor));
    btn.setAttribute('aria-label', `Fundo ${label}`);
    btn.title = label;
    btn.addEventListener('click', () => {
      selectedCardColor = color;
      renderCardColorPicker();
    });
    elements.cardColorPicker.appendChild(btn);
  }
}

function renderEditTags() {
  elements.editTagsList.innerHTML = '';
  if (draftTags.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'text-muted form-hint';
    empty.textContent = 'Nenhuma etiqueta adicionada.';
    elements.editTagsList.appendChild(empty);
  } else {
    for (const tag of draftTags) {
      const chip = document.createElement('span');
      chip.className = `chip-tag chip-tag--${tag.color}`;
      const text = document.createElement('span');
      text.textContent = tag.name;
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'tag-remove-btn';
      removeBtn.textContent = '×';
      removeBtn.setAttribute('aria-label', `Remover etiqueta "${tag.name}"`);
      removeBtn.addEventListener('click', () => {
        draftTags = draftTags.filter(
          (item) => item.name.toLowerCase() !== tag.name.toLowerCase(),
        );
        elements.tagHelperText.textContent = '';
        renderEditTags();
        renderQuickTags();
      });
      chip.append(text, removeBtn);
      elements.editTagsList.appendChild(chip);
    }
  }
  elements.addTagBtn.disabled = draftTags.length >= MAX_TAGS_PER_CARD;
}

function addDraftTag(name, color) {
  const trimmed = (name ?? '').trim();
  if (trimmed.length === 0 || trimmed.length > MAX_TAG_NAME_LENGTH) {
    elements.tagHelperText.textContent = `O nome da etiqueta deve ter entre 1 e ${MAX_TAG_NAME_LENGTH} caracteres.`;
    elements.tagHelperText.classList.add('is-error');
    return false;
  }
  if (draftTags.length >= MAX_TAGS_PER_CARD) {
    elements.tagHelperText.textContent = `Limite de ${MAX_TAGS_PER_CARD} etiquetas por cartão atingido.`;
    elements.tagHelperText.classList.add('is-error');
    return false;
  }
  if (
    draftTags.some((tag) => tag.name.toLowerCase() === trimmed.toLowerCase())
  ) {
    elements.tagHelperText.textContent = `A etiqueta "${trimmed}" já está neste cartão.`;
    elements.tagHelperText.classList.add('is-error');
    return false;
  }

  elements.tagHelperText.textContent = '';
  elements.tagHelperText.classList.remove('is-error');
  draftTags = [
    ...draftTags,
    { id: `tag-${Date.now()}-${draftTags.length}`, name: trimmed, color },
  ];
  renderEditTags();
  renderQuickTags();
  return true;
}

function renderQuickTags() {
  const board = getActiveBoard(appState);
  const available = getBoardTags(board).filter(
    (tag) =>
      !draftTags.some((d) => d.name.toLowerCase() === tag.name.toLowerCase()),
  );

  elements.quickTagsList.innerHTML = '';
  if (available.length === 0) {
    elements.quickTagsSection.hidden = true;
    return;
  }

  elements.quickTagsSection.hidden = false;
  for (const tag of available) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip-tag chip-tag--${tag.color} quick-tag-btn`;
    btn.textContent = `+ ${tag.name}`;
    btn.addEventListener('click', () => addDraftTag(tag.name, tag.color));
    elements.quickTagsList.appendChild(btn);
  }
}

function openCardDetailsModal(cardId) {
  const board = getActiveBoard(appState);
  const card = board?.cards.find((c) => c.id === cardId);
  if (!card) {
    return;
  }

  const lastColumnId = board.columns[board.columns.length - 1]?.id ?? null;

  editingCardId = card.id;
  draftTags = Array.isArray(card.tags) ? card.tags.map((t) => ({ ...t })) : [];
  selectedTagColor = TAG_COLORS[0];
  selectedCardColor = card.color ?? null;

  elements.editCardTitleInput.value = card.title;
  elements.editCardDescInput.value = card.description ?? '';
  elements.editCardDueInput.value = card.dueDate ?? '';
  elements.newTagNameInput.value = '';
  elements.tagHelperText.textContent = '';
  elements.tagHelperText.classList.remove('is-error');
  elements.archiveCardBtn.hidden = card.columnId !== lastColumnId;
  if (elements.completeCardBtn) {
    elements.completeCardBtn.hidden =
      !lastColumnId || card.columnId === lastColumnId;
  }
  if (elements.editCardOverdueBanner && elements.editCardOverdueText) {
    const dueStatus = getDueStatus(card, getTodayISO(), lastColumnId);
    if (dueStatus === 'overdue') {
      elements.editCardOverdueText.textContent = `Cartão vencido (prazo era ${formatDueDateBR(card.dueDate)})`;
      elements.editCardOverdueBanner.hidden = false;
    } else {
      elements.editCardOverdueBanner.hidden = true;
    }
  }

  populateColumnSelect(elements.editCardColumnSelect, card.columnId);
  showDialogError(elements.editCardError, null);
  updateCounter(
    elements.editCardTitleInput,
    elements.editCardTitleCounter,
    MAX_TITLE_LENGTH,
  );
  updateCounter(
    elements.editCardDescInput,
    elements.editCardDescCounter,
    MAX_DESCRIPTION_LENGTH,
    false,
  );

  renderCardColorPicker();
  renderTagColorPicker();
  renderEditTags();
  renderQuickTags();

  openDialog(elements.editCardDialog);
  elements.editCardTitleInput.focus();
}

function syncToolbarAndSummary() {
  const board = getActiveBoard(appState);
  if (elements.headerBoardSelect) {
    elements.headerBoardSelect.innerHTML = '';
    for (const item of appState.boards) {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = item.name;
      opt.selected = item.id === appState.activeBoardId;
      elements.headerBoardSelect.appendChild(opt);
    }
  }
  const todayISO = getTodayISO();
  const { overdueCount, dueTodayCount } = getBoardDueSummary(board, todayISO);
  elements.summaryOverdueText.textContent = `Vencidos: ${overdueCount}`;
  elements.summaryTodayText.textContent = `Vencem hoje: ${dueTodayCount}`;

  const archivedCount = Array.isArray(board?.archivedCards)
    ? board.archivedCards.length
    : 0;
  elements.archiveBtn.textContent = `Arquivados (${archivedCount})`;

  const boardTags = getBoardTags(board);
  const currentTagLower = filterTagName.toLowerCase();

  elements.tagFilterSelect.innerHTML =
    '<option value="">Todas as etiquetas</option>';
  let stillExists = currentTagLower === '';

  for (const tag of boardTags) {
    const opt = document.createElement('option');
    opt.value = tag.name;
    opt.textContent = tag.name;
    if (tag.name.toLowerCase() === currentTagLower) {
      opt.selected = true;
      stillExists = true;
    }
    elements.tagFilterSelect.appendChild(opt);
  }

  if (!stillExists) {
    filterTagName = '';
  }

  if (elements.tagFilterPills) {
    elements.tagFilterPills.innerHTML = '';
    const allPill = document.createElement('button');
    allPill.type = 'button';
    allPill.className = 'pill-filter';
    allPill.setAttribute('aria-pressed', String(filterTagName === ''));
    allPill.textContent = `Todas (${board?.cards.length ?? 0})`;
    allPill.addEventListener('click', () => {
      filterTagName = '';
      elements.tagFilterSelect.value = '';
      render();
    });
    elements.tagFilterPills.appendChild(allPill);

    for (const tag of boardTags) {
      const isSelected = tag.name.toLowerCase() === filterTagName.toLowerCase();
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'pill-filter';
      pill.setAttribute('aria-pressed', String(isSelected));

      const dot = document.createElement('span');
      dot.className = 'pill-dot';
      dot.setAttribute('aria-hidden', 'true');
      dot.style.backgroundColor = `var(--tag-${tag.color}-fg)`;

      const label = document.createElement('span');
      label.textContent = tag.name;

      pill.append(dot, label);
      pill.addEventListener('click', () => {
        filterTagName = isSelected ? '' : tag.name;
        elements.tagFilterSelect.value = filterTagName;
        render();
      });
      elements.tagFilterPills.appendChild(pill);
    }
  }

  const hasActiveFilter =
    filterQuery.trim() !== '' || filterTagName.trim() !== '';
  elements.clearFiltersBtn.hidden = !hasActiveFilter;
  elements.reorderPausedHint.hidden = !hasActiveFilter;

  const totalBoardCards = board?.cards.length ?? 0;
  const visibleCount = filterCards(board?.cards ?? [], {
    query: filterQuery,
    tagName: filterTagName,
  }).length;
  elements.filterEmptyBanner.hidden = !(
    hasActiveFilter &&
    totalBoardCards > 0 &&
    visibleCount === 0
  );
}

function clearFilters() {
  filterQuery = '';
  filterTagName = '';
  elements.searchInput.value = '';
  elements.tagFilterSelect.value = '';
  render();
}

function persistAndRender() {
  const board = getActiveBoard(appState);
  if (
    board &&
    !board.columns.some((col) => col.id === activeMobileColumnId)
  ) {
    activeMobileColumnId = board.columns[0]?.id ?? '';
  }
  const saved = saveState(storage, STORAGE_KEY, appState);
  if (!saved.ok) {
    showGlobalAlert(saved.error);
  }
  render();
}

function handleMoveCard(cardId, targetColumnId, options) {
  const result = moveCard(appState, cardId, targetColumnId, options);
  if (!result.ok) {
    showGlobalAlert(result.error);
    return;
  }
  appState = result.state;
  persistAndRender();
}

function handleReorderCard(cardId, options) {
  const result = reorderCard(appState, cardId, options);
  if (!result.ok) {
    showGlobalAlert(result.error);
    return;
  }
  appState = result.state;
  persistAndRender();
}

function refreshBoardsDialog() {
  showDialogError(elements.boardsError, null);
  renderBoardsList({
    container: elements.boardsList,
    boards: appState.boards,
    activeBoardId: appState.activeBoardId,
    todayISO: getTodayISO(),
    onSelectBoard: (boardId) => {
      const res = selectBoard(appState, boardId);
      if (!res.ok) {
        showDialogError(elements.boardsError, res.error);
        return;
      }
      appState = res.state;
      activeMobileColumnId = getActiveBoard(appState)?.columns[0]?.id ?? '';
      clearFilters();
      persistAndRender();
      refreshBoardsDialog();
    },
    onRenameBoard: (boardId, name) => {
      const res = renameBoard(appState, boardId, name);
      if (!res.ok) {
        showDialogError(elements.boardsError, res.error);
        return;
      }
      appState = res.state;
      persistAndRender();
      refreshBoardsDialog();
    },
    onReorderBoard: (boardId, direction) => {
      const res = reorderBoard(appState, boardId, direction);
      if (!res.ok) {
        showDialogError(elements.boardsError, res.error);
        return;
      }
      appState = res.state;
      persistAndRender();
      refreshBoardsDialog();
    },
    onDeleteBoard: (board) => {
      pendingDeleteAction = () => {
        const res = deleteBoard(appState, board.id);
        if (!res.ok) {
          showDialogError(elements.boardsError, res.error);
          return;
        }
        appState = res.state;
        activeMobileColumnId = getActiveBoard(appState)?.columns[0]?.id ?? '';
        persistAndRender();
        refreshBoardsDialog();
      };
      elements.confirmDeleteMessage.textContent = `Tem certeza que deseja excluir o quadro "${board.name}" e todos os seus cartões?`;
      openDialog(elements.confirmDeleteDialog);
    },
  });
}

function refreshColumnsDialog() {
  const board = getActiveBoard(appState);
  showDialogError(elements.columnsError, null);
  elements.columnDeletePanel.hidden = true;
  pendingDeleteColumnId = null;

  renderColumnsList({
    container: elements.columnsList,
    board,
    onRenameColumn: (colId, name) => {
      const res = renameColumn(appState, colId, name);
      if (!res.ok) {
        showDialogError(elements.columnsError, res.error);
        return;
      }
      appState = res.state;
      persistAndRender();
      refreshColumnsDialog();
    },
    onSetColumnLimit: (colId, limitVal) => {
      const res = setColumnLimit(appState, colId, limitVal);
      if (!res.ok) {
        showDialogError(elements.columnsError, res.error);
        return;
      }
      appState = res.state;
      persistAndRender();
      refreshColumnsDialog();
    },
    onReorderColumn: (colId, dir) => {
      const res = reorderColumn(appState, colId, dir);
      if (!res.ok) {
        showDialogError(elements.columnsError, res.error);
        return;
      }
      appState = res.state;
      persistAndRender();
      refreshColumnsDialog();
    },
    onRequestDeleteColumn: (col) => {
      const activeBoard = getActiveBoard(appState);
      const colCardsCount = activeBoard.cards.filter(
        (c) => c.columnId === col.id,
      ).length;
      if (colCardsCount === 0) {
        const res = deleteColumn(appState, col.id);
        if (!res.ok) {
          showDialogError(elements.columnsError, res.error);
          return;
        }
        appState = res.state;
        persistAndRender();
        refreshColumnsDialog();
        return;
      }

      pendingDeleteColumnId = col.id;
      elements.columnDeletePrompt.textContent = `A coluna "${col.name}" possui ${colCardsCount} cartão(ões).`;
      elements.columnDeleteTargetSelect.innerHTML = '';

      for (const other of activeBoard.columns) {
        if (other.id === col.id) {
          continue;
        }
        const opt = document.createElement('option');
        opt.value = other.id;
        opt.textContent = `Mover cartões para "${other.name}"`;
        elements.columnDeleteTargetSelect.appendChild(opt);
      }

      const deleteAllOpt = document.createElement('option');
      deleteAllOpt.value = '__DELETE_ALL__';
      deleteAllOpt.textContent = 'Apagar os cartões junto com a coluna';
      elements.columnDeleteTargetSelect.appendChild(deleteAllOpt);

      elements.columnDeletePanel.hidden = false;
    },
  });
}

function refreshArchiveDialog() {
  const board = getActiveBoard(appState);
  renderArchiveList({
    container: elements.archiveList,
    archivedCards: board?.archivedCards ?? [],
    onRestoreCard: (cardId) => {
      const res = restoreArchivedCard(appState, cardId);
      if (!res.ok) {
        showGlobalAlert(res.error);
        return;
      }
      appState = res.state;
      persistAndRender();
      refreshArchiveDialog();
      showToast('Cartão restaurado para a última coluna.');
    },
  });
}

function render() {
  const board = getActiveBoard(appState);
  syncToolbarAndSummary();
  renderBoard({
    board,
    todayISO: getTodayISO(),
    activeMobileColumnId,
    activeViewColumnId,
    filterQuery,
    filterTagName,
    columnsContainer: elements.boardColumns,
    mobileTabsContainer: elements.mobileTabs,
    columnViewPillsContainer: elements.columnViewPills,
    subtitleElement: elements.subtitle,
    onSelectMobileColumn: (colId) => {
      activeMobileColumnId = colId;
      render();
    },
    onSyncMobileColumn: (colId) => {
      activeMobileColumnId = colId;
    },
    onSelectViewColumn: (colId) => {
      activeViewColumnId = colId;
      if (colId) {
        activeMobileColumnId = colId;
      }
      render();
    },
    onOpenNewCard: (colId) => openNewCardModal(colId),
    onMoveCard: handleMoveCard,
    onReorderCard: handleReorderCard,
    onOpenCardDetails: openCardDetailsModal,
  });
}

// Inicialização
initTheme(elements.themeToggleBtn, storage);

if (initialLoad.error) {
  showGlobalAlert(initialLoad.error);
}

elements.globalAlertClose.addEventListener('click', () => showGlobalAlert(null));
elements.newCardBtn.addEventListener('click', () => openNewCardModal());
elements.cardDialogClose.addEventListener('click', () =>
  closeDialog(elements.cardDialog),
);
elements.cardCancelBtn.addEventListener('click', () =>
  closeDialog(elements.cardDialog),
);
elements.cardTitleInput.addEventListener('input', () => {
  updateCounter(
    elements.cardTitleInput,
    elements.cardTitleCounter,
    MAX_TITLE_LENGTH,
  );
  if (!elements.cardFormError.hidden) {
    showDialogError(elements.cardFormError, null);
  }
});

elements.cardForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const result = addCard(appState, {
    title: elements.cardTitleInput.value,
    dueDate: elements.cardDueInput.value || null,
    columnId: elements.cardColumnSelect.value,
  });

  if (!result.ok) {
    showDialogError(elements.cardFormError, result.error);
    elements.cardTitleInput.focus();
    return;
  }

  appState = result.state;
  activeMobileColumnId = result.card.columnId;
  closeDialog(elements.cardDialog);
  persistAndRender();
});

// Busca e filtro
elements.searchInput.addEventListener('input', () => {
  filterQuery = elements.searchInput.value;
  render();
});

elements.tagFilterSelect.addEventListener('change', () => {
  filterTagName = elements.tagFilterSelect.value;
  render();
});

elements.clearFiltersBtn.addEventListener('click', clearFilters);
elements.emptyClearFiltersBtn.addEventListener('click', clearFilters);

// Edição de cartão
elements.editCardCloseBtn.addEventListener('click', () =>
  closeDialog(elements.editCardDialog),
);
elements.editCardCancelBtn.addEventListener('click', () =>
  closeDialog(elements.editCardDialog),
);

elements.editCardTitleInput.addEventListener('input', () => {
  updateCounter(
    elements.editCardTitleInput,
    elements.editCardTitleCounter,
    MAX_TITLE_LENGTH,
  );
});

elements.editCardDescInput.addEventListener('input', () => {
  updateCounter(
    elements.editCardDescInput,
    elements.editCardDescCounter,
    MAX_DESCRIPTION_LENGTH,
    false,
  );
});

elements.addTagBtn.addEventListener('click', () => {
  if (addDraftTag(elements.newTagNameInput.value, selectedTagColor)) {
    elements.newTagNameInput.value = '';
    elements.newTagNameInput.focus();
  }
});

elements.newTagNameInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    if (addDraftTag(elements.newTagNameInput.value, selectedTagColor)) {
      elements.newTagNameInput.value = '';
    }
  }
});

elements.editCardForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!editingCardId) {
    return;
  }

  const result = updateCard(appState, editingCardId, {
    title: elements.editCardTitleInput.value,
    description: elements.editCardDescInput.value,
    columnId: elements.editCardColumnSelect.value,
    dueDate: elements.editCardDueInput.value || null,
    color: selectedCardColor,
    tags: draftTags,
  });

  if (!result.ok) {
    showDialogError(elements.editCardError, result.error);
    return;
  }

  appState = result.state;
  activeMobileColumnId = result.card.columnId;
  editingCardId = null;
  closeDialog(elements.editCardDialog);
  persistAndRender();
});

// Arquivar cartão da última coluna
elements.archiveCardBtn.addEventListener('click', () => {
  if (!editingCardId) {
    return;
  }
  const result = archiveCard(appState, editingCardId);
  if (!result.ok) {
    showDialogError(elements.editCardError, result.error);
    return;
  }
  appState = result.state;
  editingCardId = null;
  closeDialog(elements.editCardDialog);
  persistAndRender();
});

// Exclusão com confirmação (cartão ou quadro)
elements.deleteCardBtn.addEventListener('click', () => {
  const board = getActiveBoard(appState);
  const card = board?.cards.find((c) => c.id === editingCardId);
  if (!card) {
    return;
  }
  pendingDeleteAction = () => {
    const result = deleteCard(appState, card.id);
    if (!result.ok) {
      showGlobalAlert(result.error);
      return;
    }
    appState = result.state;
    editingCardId = null;
    closeDialog(elements.editCardDialog);
    persistAndRender();
  };
  elements.confirmDeleteMessage.textContent = `Tem certeza que deseja excluir o cartão "${card.title}"? Esta ação não pode ser desfeita.`;
  openDialog(elements.confirmDeleteDialog);
});

elements.confirmDeleteCancelBtn.addEventListener('click', () => {
  pendingDeleteAction = null;
  closeDialog(elements.confirmDeleteDialog);
});

elements.confirmDeleteOkBtn.addEventListener('click', () => {
  const action = pendingDeleteAction;
  pendingDeleteAction = null;
  closeDialog(elements.confirmDeleteDialog);
  if (typeof action === 'function') {
    action();
  }
});

// Meus quadros e backup JSON
elements.manageBoardsBtn.addEventListener('click', () => {
  elements.backupFeedback.textContent = '';
  refreshBoardsDialog();
  openDialog(elements.boardsDialog);
});
elements.boardsCloseBtn.addEventListener('click', () =>
  closeDialog(elements.boardsDialog),
);

elements.newBoardForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const res = addBoard(appState, elements.newBoardNameInput.value);
  if (!res.ok) {
    showDialogError(elements.boardsError, res.error);
    return;
  }
  elements.newBoardNameInput.value = '';
  appState = res.state;
  activeMobileColumnId = getActiveBoard(appState)?.columns[0]?.id ?? '';
  clearFilters();
  persistAndRender();
  refreshBoardsDialog();
});

elements.exportBackupBtn.addEventListener('click', () => {
  const exported = exportBackupJSON(appState);
  if (!exported.ok) {
    showDialogError(elements.boardsError, exported.error);
    return;
  }
  const blob = new Blob([exported.json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `quadro-vivo-backup-${getTodayISO()}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
  elements.backupFeedback.textContent =
    'Cópia de segurança gerada e baixada com sucesso.';
});

elements.importBackupInput.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) {
    return;
  }

  const content = await file.text();
  const parsed = parseAndValidateBackup(content);
  if (!parsed.ok) {
    showDialogError(elements.boardsError, parsed.error);
    return;
  }

  pendingRestoreState = parsed.state;
  openDialog(elements.confirmRestoreDialog);
});

elements.confirmRestoreCancelBtn.addEventListener('click', () => {
  pendingRestoreState = null;
  closeDialog(elements.confirmRestoreDialog);
});

elements.confirmRestoreOkBtn.addEventListener('click', () => {
  if (!pendingRestoreState) {
    return;
  }
  appState = pendingRestoreState;
  pendingRestoreState = null;
  activeMobileColumnId = getActiveBoard(appState)?.columns[0]?.id ?? '';
  closeDialog(elements.confirmRestoreDialog);
  clearFilters();
  persistAndRender();
  refreshBoardsDialog();
  elements.backupFeedback.textContent =
    'Cópia de segurança restaurada com sucesso.';
});

// Gerenciar colunas
elements.manageColumnsBtn.addEventListener('click', () => {
  refreshColumnsDialog();
  openDialog(elements.columnsDialog);
});
elements.columnsCloseBtn.addEventListener('click', () =>
  closeDialog(elements.columnsDialog),
);

elements.newColumnForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const res = addColumn(appState, {
    name: elements.newColumnNameInput.value,
    limit: elements.newColumnLimitInput.value || null,
  });
  if (!res.ok) {
    showDialogError(elements.columnsError, res.error);
    return;
  }
  elements.newColumnNameInput.value = '';
  elements.newColumnLimitInput.value = '';
  appState = res.state;
  persistAndRender();
  refreshColumnsDialog();
});

elements.columnDeleteCancelBtn.addEventListener('click', () => {
  pendingDeleteColumnId = null;
  elements.columnDeletePanel.hidden = true;
});

elements.columnDeleteConfirmBtn.addEventListener('click', () => {
  if (!pendingDeleteColumnId) {
    return;
  }
  const choice = elements.columnDeleteTargetSelect.value;
  const moveToColumnId = choice === '__DELETE_ALL__' ? null : choice;
  const res = deleteColumn(appState, pendingDeleteColumnId, { moveToColumnId });
  if (!res.ok) {
    showDialogError(elements.columnsError, res.error);
    return;
  }
  pendingDeleteColumnId = null;
  elements.columnDeletePanel.hidden = true;
  appState = res.state;
  persistAndRender();
  refreshColumnsDialog();
});

// Arquivados e Ajuda
elements.archiveBtn.addEventListener('click', () => {
  refreshArchiveDialog();
  openDialog(elements.archiveDialog);
});
elements.archiveCloseBtn.addEventListener('click', () =>
  closeDialog(elements.archiveDialog),
);

elements.helpBtn.addEventListener('click', () => openDialog(elements.helpDialog));
elements.helpCloseBtn.addEventListener('click', () =>
  closeDialog(elements.helpDialog),
);

if (elements.completeCardBtn) {
  elements.completeCardBtn.addEventListener('click', () => {
    const board = getActiveBoard(appState);
    const lastColumnId = board?.columns[board.columns.length - 1]?.id ?? null;
    if (!editingCardId || !lastColumnId) {
      return;
    }
    const result = moveCard(appState, editingCardId, lastColumnId);
    if (!result.ok) {
      showDialogError(elements.editCardError, result.error);
      return;
    }
    appState = result.state;
    editingCardId = null;
    closeDialog(elements.editCardDialog);
    persistAndRender();
    showToast('Cartão movido para concluído.');
  });
}

if (elements.headerBoardSelect) {
  elements.headerBoardSelect.addEventListener('change', () => {
    const res = selectBoard(appState, elements.headerBoardSelect.value);
    if (!res.ok) {
      showGlobalAlert(res.error);
      return;
    }
    appState = res.state;
    activeMobileColumnId = getActiveBoard(appState)?.columns[0]?.id ?? '';
    activeViewColumnId = null;
    clearFilters();
    persistAndRender();
  });
}

if (elements.navBoardBtn) {
  elements.navBoardBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

for (const btn of elements.bottomNavBtns) {
  btn.addEventListener('click', () => {
    const target = btn.dataset.bottomNav;
    for (const item of elements.bottomNavBtns) {
      const isCurrent = item === btn;
      item.classList.toggle('is-active', isCurrent);
      if (isCurrent) {
        item.setAttribute('aria-current', 'page');
      } else {
        item.removeAttribute('aria-current');
      }
    }
    if (target === 'boards') {
      refreshBoardsDialog();
      openDialog(elements.boardsDialog);
    } else if (target === 'archive') {
      refreshArchiveDialog();
      openDialog(elements.archiveDialog);
    } else if (target === 'help') {
      openDialog(elements.helpDialog);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

function keepFocusedFieldAboveKeyboard(target) {
  if (!(target instanceof HTMLElement)) {
    return;
  }
  const tag = target.tagName;
  if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
    return;
  }
  const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
  if (!isCoarse) {
    return;
  }
  requestAnimationFrame(() => {
    target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
}

document.addEventListener('focusin', (event) => {
  keepFocusedFieldAboveKeyboard(event.target);
});

if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => {
    keepFocusedFieldAboveKeyboard(document.activeElement);
  });
}

document.addEventListener(
  'pointerdown',
  (event) => {
    const mode =
      event.pointerType === 'touch' || event.pointerType === 'pen'
        ? 'touch'
        : 'mouse';
    if (document.documentElement.dataset.inputMode !== mode) {
      document.documentElement.dataset.inputMode = mode;
    }
  },
  { passive: true },
);

render();

import {
  MAX_DESCRIPTION_LENGTH,
  MAX_TAGS_PER_CARD,
  MAX_TAG_NAME_LENGTH,
  MAX_TITLE_LENGTH,
  TAG_COLORS,
  addCard,
  deleteCard,
  filterCards,
  getActiveBoard,
  getBoardTags,
  getTodayISO,
  moveCard,
  reorderCard,
  updateCard,
} from './domain/board-service.js';
import {
  STORAGE_KEY,
  loadState,
  saveState,
} from './domain/storage-service.js';
import { renderBoard } from './ui/board-view.js';
import { initTheme } from './ui/theme-service.js';

const TAG_COLOR_LABELS = Object.freeze({
  blue: 'Azul',
  green: 'Verde',
  amber: 'Amarelo',
  red: 'Vermelho',
  purple: 'Roxo',
});

const elements = {
  subtitle: document.getElementById('board-subtitle'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  newCardBtn: document.getElementById('new-card-btn'),
  searchInput: document.getElementById('search-input'),
  tagFilterSelect: document.getElementById('tag-filter-select'),
  clearFiltersBtn: document.getElementById('clear-filters-btn'),
  reorderPausedHint: document.getElementById('reorder-paused-hint'),
  filterEmptyBanner: document.getElementById('filter-empty-banner'),
  emptyClearFiltersBtn: document.getElementById('empty-clear-filters-btn'),
  globalAlert: document.getElementById('global-alert'),
  globalAlertText: document.getElementById('global-alert-text'),
  globalAlertClose: document.getElementById('global-alert-close'),
  mobileTabs: document.getElementById('mobile-tabs-list'),
  boardColumns: document.getElementById('board-columns'),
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
  editCardError: document.getElementById('edit-card-error'),
  editCardTitleInput: document.getElementById('edit-card-title-input'),
  editCardTitleCounter: document.getElementById('edit-card-title-counter'),
  editCardDescInput: document.getElementById('edit-card-desc-input'),
  editCardDescCounter: document.getElementById('edit-card-desc-counter'),
  editCardColumnSelect: document.getElementById('edit-card-column-select'),
  editCardDueInput: document.getElementById('edit-card-due-input'),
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
  confirmDeleteDialog: document.getElementById('confirm-delete-dialog'),
  confirmDeleteMessage: document.getElementById('confirm-delete-message'),
  confirmDeleteCancelBtn: document.getElementById('confirm-delete-cancel-btn'),
  confirmDeleteOkBtn: document.getElementById('confirm-delete-ok-btn'),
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
let filterQuery = '';
let filterTagName = '';
let editingCardId = null;
let draftTags = [];
let selectedTagColor = TAG_COLORS[0];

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

  editingCardId = card.id;
  draftTags = Array.isArray(card.tags) ? card.tags.map((t) => ({ ...t })) : [];
  selectedTagColor = TAG_COLORS[0];

  elements.editCardTitleInput.value = card.title;
  elements.editCardDescInput.value = card.description ?? '';
  elements.editCardDueInput.value = card.dueDate ?? '';
  elements.newTagNameInput.value = '';
  elements.tagHelperText.textContent = '';
  elements.tagHelperText.classList.remove('is-error');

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

  renderTagColorPicker();
  renderEditTags();
  renderQuickTags();

  openDialog(elements.editCardDialog);
  elements.editCardTitleInput.focus();
}

function syncFilterControls() {
  const board = getActiveBoard(appState);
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
  const saved = saveState(storage, STORAGE_KEY, appState);
  if (!saved.ok) {
    showGlobalAlert(saved.error);
  }
  render();
}

function handleMoveCard(cardId, targetColumnId) {
  const result = moveCard(appState, cardId, targetColumnId);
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

function render() {
  const board = getActiveBoard(appState);
  syncFilterControls();
  renderBoard({
    board,
    todayISO: getTodayISO(),
    activeMobileColumnId,
    filterQuery,
    filterTagName,
    columnsContainer: elements.boardColumns,
    mobileTabsContainer: elements.mobileTabs,
    subtitleElement: elements.subtitle,
    onSelectMobileColumn: (colId) => {
      activeMobileColumnId = colId;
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

// Exclusão com confirmação
elements.deleteCardBtn.addEventListener('click', () => {
  const board = getActiveBoard(appState);
  const card = board?.cards.find((c) => c.id === editingCardId);
  if (!card) {
    return;
  }
  elements.confirmDeleteMessage.textContent = `Tem certeza que deseja excluir o cartão "${card.title}"? Esta ação não pode ser desfeita.`;
  openDialog(elements.confirmDeleteDialog);
});

elements.confirmDeleteCancelBtn.addEventListener('click', () => {
  closeDialog(elements.confirmDeleteDialog);
});

elements.confirmDeleteOkBtn.addEventListener('click', () => {
  if (!editingCardId) {
    return;
  }
  const result = deleteCard(appState, editingCardId);
  if (!result.ok) {
    showGlobalAlert(result.error);
    return;
  }
  appState = result.state;
  editingCardId = null;
  closeDialog(elements.confirmDeleteDialog);
  closeDialog(elements.editCardDialog);
  persistAndRender();
});

render();

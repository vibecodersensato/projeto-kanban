import {
  MAX_TITLE_LENGTH,
  addCard,
  getActiveBoard,
  getTodayISO,
  moveCard,
} from './domain/board-service.js';
import {
  STORAGE_KEY,
  loadState,
  saveState,
} from './domain/storage-service.js';
import { renderBoard } from './ui/board-view.js';
import { initTheme } from './ui/theme-service.js';

const elements = {
  subtitle: document.getElementById('board-subtitle'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  newCardBtn: document.getElementById('new-card-btn'),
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

function showGlobalAlert(message) {
  if (!message) {
    elements.globalAlert.hidden = true;
    elements.globalAlertText.textContent = '';
    return;
  }
  elements.globalAlertText.textContent = message;
  elements.globalAlert.hidden = false;
}

function showFormError(message) {
  if (!message) {
    elements.cardFormError.hidden = true;
    elements.cardFormError.textContent = '';
    return;
  }
  elements.cardFormError.textContent = message;
  elements.cardFormError.hidden = false;
}

function updateTitleCounter() {
  const remaining = MAX_TITLE_LENGTH - elements.cardTitleInput.value.trim().length;
  if (remaining >= 0) {
    elements.cardTitleCounter.textContent = `${remaining} caracteres restantes`;
    elements.cardTitleCounter.classList.remove('is-error');
  } else {
    elements.cardTitleCounter.textContent = `Excedeu em ${Math.abs(remaining)} caractere(s) o limite de ${MAX_TITLE_LENGTH}`;
    elements.cardTitleCounter.classList.add('is-error');
  }
}

function populateColumnSelect(selectedColumnId) {
  const board = getActiveBoard(appState);
  elements.cardColumnSelect.innerHTML = '';
  if (!board) {
    return;
  }
  for (const col of board.columns) {
    const option = document.createElement('option');
    option.value = col.id;
    option.textContent = col.name;
    option.selected = col.id === selectedColumnId;
    elements.cardColumnSelect.appendChild(option);
  }
}

function openNewCardModal(defaultColumnId = null) {
  const board = getActiveBoard(appState);
  const targetCol = defaultColumnId || board?.columns[0]?.id || 'col-todo';

  elements.cardForm.reset();
  populateColumnSelect(targetCol);
  showFormError(null);
  updateTitleCounter();

  if (typeof elements.cardDialog.showModal === 'function') {
    elements.cardDialog.showModal();
  } else {
    elements.cardDialog.setAttribute('open', '');
  }
  elements.cardTitleInput.focus();
}

function closeNewCardModal() {
  if (typeof elements.cardDialog.close === 'function') {
    elements.cardDialog.close();
  } else {
    elements.cardDialog.removeAttribute('open');
  }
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

function render() {
  const board = getActiveBoard(appState);
  renderBoard({
    board,
    todayISO: getTodayISO(),
    activeMobileColumnId,
    columnsContainer: elements.boardColumns,
    mobileTabsContainer: elements.mobileTabs,
    subtitleElement: elements.subtitle,
    onSelectMobileColumn: (colId) => {
      activeMobileColumnId = colId;
      render();
    },
    onOpenNewCard: (colId) => openNewCardModal(colId),
    onMoveCard: handleMoveCard,
  });
}

// Inicialização
initTheme(elements.themeToggleBtn, storage);

if (initialLoad.error) {
  showGlobalAlert(initialLoad.error);
}

elements.globalAlertClose.addEventListener('click', () => showGlobalAlert(null));
elements.newCardBtn.addEventListener('click', () => openNewCardModal());
elements.cardDialogClose.addEventListener('click', closeNewCardModal);
elements.cardCancelBtn.addEventListener('click', closeNewCardModal);
elements.cardTitleInput.addEventListener('input', () => {
  updateTitleCounter();
  if (!elements.cardFormError.hidden) {
    showFormError(null);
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
    showFormError(result.error);
    elements.cardTitleInput.focus();
    return;
  }

  appState = result.state;
  activeMobileColumnId = result.card.columnId;
  closeNewCardModal();
  persistAndRender();
});

render();

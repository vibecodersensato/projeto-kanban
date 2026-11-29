import { formatDueDateBR, getDueStatus } from '../domain/board-service.js';

const DUE_BADGE_META = Object.freeze({
  overdue: {
    className: 'badge-overdue',
    icon: '⚠',
    prefix: 'Vencido',
  },
  'due-today': {
    className: 'badge-due-today',
    icon: '●',
    prefix: 'Vence hoje',
  },
  done: {
    className: 'badge-done',
    icon: '✓',
    prefix: 'Concluído',
  },
  scheduled: {
    className: 'badge-scheduled',
    icon: '◷',
    prefix: 'Prazo',
  },
});

/**
 * Cria o elemento de badge de prazo quando o cartão possui data.
 * @param {object} card
 * @param {string} todayISO
 * @param {string} lastColumnId
 * @returns {HTMLSpanElement|null}
 */
function createDueBadge(card, todayISO, lastColumnId) {
  const status = getDueStatus(card, todayISO, lastColumnId);
  if (status === 'none') {
    return null;
  }

  const meta = DUE_BADGE_META[status];
  const badge = document.createElement('span');
  badge.className = meta.className;

  const iconSpan = document.createElement('span');
  iconSpan.setAttribute('aria-hidden', 'true');
  iconSpan.textContent = meta.icon;

  const textSpan = document.createElement('span');
  textSpan.textContent = `${meta.prefix} · ${formatDueDateBR(card.dueDate)}`;

  badge.append(iconSpan, textSpan);
  return badge;
}

/**
 * Cria o elemento visual e acessível de um cartão de tarefa.
 * @param {object} card
 * @param {Array<object>} columns
 * @param {string} todayISO
 * @param {string} lastColumnId
 * @param {(cardId: string, targetColumnId: string) => void} onMoveCard
 * @returns {HTMLElement}
 */
function createCardElement(card, columns, todayISO, lastColumnId, onMoveCard) {
  const article = document.createElement('article');
  article.className = 'card-task';
  article.draggable = true;
  article.dataset.cardId = card.id;

  article.addEventListener('dragstart', (event) => {
    article.classList.add('is-dragging');
    event.dataTransfer?.setData('text/plain', card.id);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
  });

  article.addEventListener('dragend', () => {
    article.classList.remove('is-dragging');
  });

  const titleEl = document.createElement('h3');
  titleEl.className = 'card-title';
  titleEl.textContent = card.title;
  article.appendChild(titleEl);

  const badge = createDueBadge(card, todayISO, lastColumnId);
  if (badge) {
    const metaRow = document.createElement('div');
    metaRow.className = 'card-meta';
    metaRow.appendChild(badge);
    article.appendChild(metaRow);
  }

  const moveRow = document.createElement('div');
  moveRow.className = 'card-move-row';

  const selectId = `move-${card.id}`;
  const moveLabel = document.createElement('label');
  moveLabel.className = 'card-move-label';
  moveLabel.htmlFor = selectId;
  moveLabel.textContent = 'Mover para:';

  const moveSelect = document.createElement('select');
  moveSelect.id = selectId;
  moveSelect.className = 'input-field card-move-select';
  moveSelect.setAttribute('aria-label', `Mover cartão "${card.title}" para`);

  for (const col of columns) {
    const option = document.createElement('option');
    option.value = col.id;
    option.textContent = col.name;
    option.selected = col.id === card.columnId;
    moveSelect.appendChild(option);
  }

  moveSelect.addEventListener('change', (event) => {
    const targetColumnId = event.target.value;
    if (targetColumnId && targetColumnId !== card.columnId) {
      onMoveCard(card.id, targetColumnId);
    }
  });

  moveRow.append(moveLabel, moveSelect);
  article.appendChild(moveRow);

  return article;
}

/**
 * Renderiza o quadro completo (abas móveis, colunas e cartões).
 * @param {object} params
 */
export function renderBoard({
  board,
  todayISO,
  activeMobileColumnId,
  columnsContainer,
  mobileTabsContainer,
  subtitleElement,
  onSelectMobileColumn,
  onOpenNewCard,
  onMoveCard,
}) {
  if (!board) {
    return;
  }

  if (subtitleElement) {
    subtitleElement.textContent = board.name;
  }

  const lastColumnId = board.columns[board.columns.length - 1]?.id ?? null;

  // Renderiza abas para telas estreitas (celular)
  if (mobileTabsContainer) {
    mobileTabsContainer.innerHTML = '';
    for (const col of board.columns) {
      const count = board.cards.filter((c) => c.columnId === col.id).length;
      const tabBtn = document.createElement('button');
      tabBtn.type = 'button';
      tabBtn.className = 'mobile-tab-btn';
      tabBtn.setAttribute('role', 'tab');
      tabBtn.setAttribute(
        'aria-selected',
        String(col.id === activeMobileColumnId),
      );
      tabBtn.textContent = `${col.name} (${count})`;
      tabBtn.addEventListener('click', () => onSelectMobileColumn(col.id));
      mobileTabsContainer.appendChild(tabBtn);
    }
  }

  // Renderiza colunas
  columnsContainer.innerHTML = '';

  for (const col of board.columns) {
    const colCards = board.cards.filter((card) => card.columnId === col.id);

    const section = document.createElement('section');
    section.className = 'column-track';
    section.dataset.columnId = col.id;
    section.setAttribute('aria-label', `Coluna ${col.name}`);

    if (col.id !== activeMobileColumnId) {
      section.classList.add('is-mobile-hidden');
    }

    section.addEventListener('dragover', (event) => {
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
      }
      section.classList.add('is-drop-target');
    });

    section.addEventListener('dragleave', (event) => {
      if (!section.contains(event.relatedTarget)) {
        section.classList.remove('is-drop-target');
      }
    });

    section.addEventListener('drop', (event) => {
      event.preventDefault();
      section.classList.remove('is-drop-target');
      const draggedCardId = event.dataTransfer?.getData('text/plain');
      if (draggedCardId) {
        onMoveCard(draggedCardId, col.id);
      }
    });

    const header = document.createElement('div');
    header.className = 'column-header';

    const title = document.createElement('h2');
    title.className = 'column-title';
    title.textContent = col.name;

    const countBadge = document.createElement('span');
    countBadge.className = 'column-count';
    countBadge.textContent = String(colCards.length);
    countBadge.setAttribute('aria-label', `${colCards.length} cartões`);

    header.append(title, countBadge);
    section.appendChild(header);

    const cardsList = document.createElement('div');
    cardsList.className = 'column-cards';

    if (colCards.length === 0) {
      const emptyMsg = document.createElement('p');
      emptyMsg.className = 'column-empty';
      emptyMsg.textContent = 'Nenhum cartão nesta etapa';
      cardsList.appendChild(emptyMsg);
    } else {
      for (const card of colCards) {
        cardsList.appendChild(
          createCardElement(
            card,
            board.columns,
            todayISO,
            lastColumnId,
            onMoveCard,
          ),
        );
      }
    }

    section.appendChild(cardsList);

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'button-ghost column-add-btn';
    addBtn.textContent = '+ Adicionar cartão';
    addBtn.addEventListener('click', () => onOpenNewCard(col.id));
    section.appendChild(addBtn);

    columnsContainer.appendChild(section);
  }
}

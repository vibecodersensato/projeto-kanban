import {
  filterCards,
  formatDueDateBR,
  getDueStatus,
} from '../domain/board-service.js';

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

function createTagsRow(tags) {
  if (!Array.isArray(tags) || tags.length === 0) {
    return null;
  }

  const row = document.createElement('div');
  row.className = 'card-tags';

  for (const tag of tags) {
    const chip = document.createElement('span');
    chip.className = `chip-tag chip-tag--${tag.color || 'blue'}`;
    chip.textContent = tag.name;
    row.appendChild(chip);
  }

  return row;
}

function createCardElement({
  card,
  columns,
  todayISO,
  lastColumnId,
  indexInColumn,
  totalInColumn,
  hasActiveFilter,
  onMoveCard,
  onReorderCard,
  onOpenCardDetails,
}) {
  const article = document.createElement('article');
  article.className = 'card-task';
  article.draggable = true;
  article.dataset.cardId = card.id;
  article.dataset.columnId = card.columnId;
  article.dataset.colIndex = String(indexInColumn);

  article.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      article.draggable = false;
    } else {
      article.draggable = true;
    }
  });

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

  article.addEventListener('dragover', (event) => {
    if (hasActiveFilter) {
      return;
    }
    event.preventDefault();
  });

  article.addEventListener('drop', (event) => {
    const draggedCardId = event.dataTransfer?.getData('text/plain');
    if (!draggedCardId || draggedCardId === card.id) {
      return;
    }

    const draggedEl = document.querySelector(
      `[data-card-id="${CSS.escape(draggedCardId)}"]`,
    );
    if (draggedEl && draggedEl.dataset.columnId === card.columnId) {
      if (hasActiveFilter) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const rect = article.getBoundingClientRect();
      const dropAfter = event.clientY > rect.top + rect.height / 2;
      const draggedIndex = Number(draggedEl.dataset.colIndex);
      let targetIndex = dropAfter ? indexInColumn + 1 : indexInColumn;
      if (draggedIndex < targetIndex) {
        targetIndex -= 1;
      }
      onReorderCard(draggedCardId, { targetIndex });
    }
  });

  const tagsRow = createTagsRow(card.tags);
  if (tagsRow) {
    article.appendChild(tagsRow);
  }

  const titleEl = document.createElement('h3');
  titleEl.className = 'card-title';
  titleEl.textContent = card.title;
  article.appendChild(titleEl);

  if (card.description && card.description.trim() !== '') {
    const descHint = document.createElement('p');
    descHint.className = 'card-desc-hint';
    descHint.textContent = card.description.trim();
    article.appendChild(descHint);
  }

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

  const actionsRow = document.createElement('div');
  actionsRow.className = 'card-actions-row';

  const dragHandle = document.createElement('button');
  dragHandle.type = 'button';
  dragHandle.className = 'button-ghost card-drag-handle';
  dragHandle.textContent = '⠿';
  dragHandle.title = 'Arrastar cartão';
  dragHandle.setAttribute('aria-label', `Arrastar cartão "${card.title}"`);

  let activeTouchDrag = null;
  dragHandle.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    dragHandle.setPointerCapture?.(event.pointerId);
    article.classList.add('is-dragging');
    activeTouchDrag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    };
  });

  dragHandle.addEventListener('pointerup', (event) => {
    if (!activeTouchDrag || activeTouchDrag.pointerId !== event.pointerId) {
      return;
    }
    activeTouchDrag = null;
    article.classList.remove('is-dragging');
    dragHandle.releasePointerCapture?.(event.pointerId);

    const dropTarget = document.elementFromPoint(event.clientX, event.clientY);
    const targetCard = dropTarget?.closest?.('[data-card-id]');
    if (targetCard && targetCard !== article) {
      const targetColId = targetCard.dataset.columnId;
      if (targetColId === card.columnId) {
        if (!hasActiveFilter) {
          const rect = targetCard.getBoundingClientRect();
          const dropAfter = event.clientY > rect.top + rect.height / 2;
          let targetIndex = Number(targetCard.dataset.colIndex) + (dropAfter ? 1 : 0);
          if (indexInColumn < targetIndex) {
            targetIndex -= 1;
          }
          onReorderCard(card.id, { targetIndex });
        }
        return;
      }
      if (targetColId) {
        onMoveCard(card.id, targetColId);
        return;
      }
    }

    const targetColumn = dropTarget?.closest?.('[data-column-id]');
    if (targetColumn && targetColumn.dataset.columnId !== card.columnId) {
      onMoveCard(card.id, targetColumn.dataset.columnId);
    }
  });

  dragHandle.addEventListener('pointercancel', (event) => {
    if (activeTouchDrag && activeTouchDrag.pointerId === event.pointerId) {
      activeTouchDrag = null;
      article.classList.remove('is-dragging');
      dragHandle.releasePointerCapture?.(event.pointerId);
    }
  });

  const detailsBtn = document.createElement('button');
  detailsBtn.type = 'button';
  detailsBtn.className = 'button-ghost';
  detailsBtn.textContent = 'Detalhes';
  detailsBtn.setAttribute('aria-label', `Abrir detalhes de "${card.title}"`);
  detailsBtn.addEventListener('click', () => onOpenCardDetails(card.id));

  const reorderGroup = document.createElement('div');
  reorderGroup.className = 'card-reorder-group';

  const upBtn = document.createElement('button');
  upBtn.type = 'button';
  upBtn.className = 'button-ghost card-icon-btn';
  upBtn.textContent = '↑';
  upBtn.title = 'Subir cartão na coluna';
  upBtn.setAttribute('aria-label', `Subir cartão "${card.title}"`);
  upBtn.disabled = hasActiveFilter || indexInColumn === 0;
  upBtn.addEventListener('click', () =>
    onReorderCard(card.id, { direction: 'up' }),
  );

  const downBtn = document.createElement('button');
  downBtn.type = 'button';
  downBtn.className = 'button-ghost card-icon-btn';
  downBtn.textContent = '↓';
  downBtn.title = 'Descer cartão na coluna';
  downBtn.setAttribute('aria-label', `Descer cartão "${card.title}"`);
  downBtn.disabled = hasActiveFilter || indexInColumn >= totalInColumn - 1;
  downBtn.addEventListener('click', () =>
    onReorderCard(card.id, { direction: 'down' }),
  );

  reorderGroup.append(upBtn, downBtn);

  const touchMenuWrap = document.createElement('div');
  touchMenuWrap.className = 'card-touch-menu-wrap';

  const moreBtn = document.createElement('button');
  moreBtn.type = 'button';
  moreBtn.className = 'button-subtle card-more-btn';
  moreBtn.textContent = '⋯ Ações';
  moreBtn.setAttribute('aria-expanded', 'false');
  moreBtn.setAttribute('aria-haspopup', 'true');
  moreBtn.setAttribute('aria-label', `Mais ações de "${card.title}"`);

  const touchMenu = document.createElement('div');
  touchMenu.className = 'card-touch-menu';
  touchMenu.hidden = true;

  const touchUpBtn = document.createElement('button');
  touchUpBtn.type = 'button';
  touchUpBtn.className = 'button-ghost card-touch-menu-item';
  touchUpBtn.textContent = '↑ Subir na coluna';
  touchUpBtn.disabled = hasActiveFilter || indexInColumn === 0;
  touchUpBtn.addEventListener('click', () => {
    touchMenu.hidden = true;
    moreBtn.setAttribute('aria-expanded', 'false');
    onReorderCard(card.id, { direction: 'up' });
  });

  const touchDownBtn = document.createElement('button');
  touchDownBtn.type = 'button';
  touchDownBtn.className = 'button-ghost card-touch-menu-item';
  touchDownBtn.textContent = '↓ Descer na coluna';
  touchDownBtn.disabled = hasActiveFilter || indexInColumn >= totalInColumn - 1;
  touchDownBtn.addEventListener('click', () => {
    touchMenu.hidden = true;
    moreBtn.setAttribute('aria-expanded', 'false');
    onReorderCard(card.id, { direction: 'down' });
  });

  moreBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    const nextOpen = touchMenu.hidden;
    touchMenu.hidden = !nextOpen;
    moreBtn.setAttribute('aria-expanded', String(nextOpen));
  });

  touchMenu.append(touchUpBtn, touchDownBtn);
  touchMenuWrap.append(moreBtn, touchMenu);

  actionsRow.append(dragHandle, detailsBtn, reorderGroup, touchMenuWrap);
  article.appendChild(actionsRow);

  return article;
}

/**
 * Renderiza o quadro completo (abas móveis, colunas e cartões filtrados).
 * @param {object} params
 */
export function renderBoard({
  board,
  todayISO,
  activeMobileColumnId,
  activeViewColumnId = null,
  filterQuery = '',
  filterTagName = '',
  columnsContainer,
  mobileTabsContainer,
  columnViewPillsContainer = null,
  subtitleElement,
  onSelectMobileColumn,
  onSelectViewColumn = null,
  onOpenNewCard,
  onMoveCard,
  onReorderCard,
  onOpenCardDetails,
}) {
  if (!board) {
    return;
  }

  if (subtitleElement) {
    subtitleElement.textContent = board.name;
  }

  const hasActiveFilter =
    filterQuery.trim() !== '' || filterTagName.trim() !== '';
  const lastColumnId = board.columns[board.columns.length - 1]?.id ?? null;

  if (mobileTabsContainer) {
    mobileTabsContainer.innerHTML = '';
    for (const col of board.columns) {
      const allColCards = board.cards.filter((c) => c.columnId === col.id);
      const visibleColCards = filterCards(allColCards, {
        query: filterQuery,
        tagName: filterTagName,
      });
      const countText = hasActiveFilter
        ? `${visibleColCards.length}/${allColCards.length}`
        : `${allColCards.length}`;

      const tabBtn = document.createElement('button');
      tabBtn.type = 'button';
      tabBtn.className = 'mobile-tab-btn';
      tabBtn.setAttribute('role', 'tab');
      tabBtn.setAttribute(
        'aria-selected',
        String(col.id === activeMobileColumnId),
      );
      tabBtn.textContent = `${col.name} (${countText})`;
      tabBtn.addEventListener('click', () => onSelectMobileColumn(col.id));
      mobileTabsContainer.appendChild(tabBtn);
    }
  }

  if (columnViewPillsContainer && onSelectViewColumn) {
    columnViewPillsContainer.innerHTML = '';
    const totalVisible = filterCards(board.cards, {
      query: filterQuery,
      tagName: filterTagName,
    }).length;
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'pill-filter';
    allBtn.setAttribute('role', 'tab');
    allBtn.setAttribute('aria-selected', String(activeViewColumnId === null));
    allBtn.textContent = hasActiveFilter
      ? `Todas as Colunas (${totalVisible}/${board.cards.length})`
      : `Todas as Colunas (${board.cards.length})`;
    allBtn.addEventListener('click', () => onSelectViewColumn(null));
    columnViewPillsContainer.appendChild(allBtn);

    for (const col of board.columns) {
      const allColCards = board.cards.filter((c) => c.columnId === col.id);
      const visibleColCards = filterCards(allColCards, {
        query: filterQuery,
        tagName: filterTagName,
      });
      const isOver = typeof col.limit === 'number' && allColCards.length > col.limit;
      const colBtn = document.createElement('button');
      colBtn.type = 'button';
      colBtn.className = isOver ? 'pill-filter is-over-limit' : 'pill-filter';
      colBtn.setAttribute('role', 'tab');
      colBtn.setAttribute('aria-selected', String(activeViewColumnId === col.id));
      const baseText = hasActiveFilter
        ? `${visibleColCards.length}/${allColCards.length}`
        : `${allColCards.length}`;
      colBtn.textContent =
        typeof col.limit === 'number'
          ? `${col.name} ${baseText}/${col.limit}${isOver ? ' ⚠' : ''}`
          : `${col.name} (${baseText})`;
      colBtn.addEventListener('click', () => onSelectViewColumn(col.id));
      columnViewPillsContainer.appendChild(colBtn);
    }
  }

  columnsContainer.innerHTML = '';

  for (const col of board.columns) {
    if (activeViewColumnId !== null && col.id !== activeViewColumnId) {
      continue;
    }
    const allColCards = board.cards.filter((card) => card.columnId === col.id);
    const visibleColCards = filterCards(allColCards, {
      query: filterQuery,
      tagName: filterTagName,
    });

    const section = document.createElement('section');
    section.className = 'column-track';
    section.dataset.columnId = col.id;
    section.setAttribute('aria-label', `Coluna ${col.name}`);

    const isWipExceeded =
      typeof col.limit === 'number' && allColCards.length > col.limit;
    if (isWipExceeded) {
      section.classList.add('is-wip-exceeded', 'is-over-limit');
    }

    if (activeViewColumnId === null && col.id !== activeMobileColumnId) {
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
    const baseCount = hasActiveFilter
      ? `${visibleColCards.length}/${allColCards.length}`
      : String(allColCards.length);
    countBadge.textContent =
      typeof col.limit === 'number' ? `${baseCount} · máx ${col.limit}` : baseCount;
    countBadge.setAttribute(
      'aria-label',
      hasActiveFilter
        ? `${visibleColCards.length} de ${allColCards.length} cartões`
        : `${allColCards.length} cartões`,
    );

    header.append(title, countBadge);
    section.appendChild(header);

    if (isWipExceeded) {
      const wipAlert = document.createElement('div');
      wipAlert.className = 'wip-banner';
      wipAlert.setAttribute('role', 'status');
      wipAlert.textContent = `⚠ Limite da coluna ultrapassado (${allColCards.length}/${col.limit})`;
      section.appendChild(wipAlert);
    }

    const cardsList = document.createElement('div');
    cardsList.className = 'column-cards';

    if (visibleColCards.length === 0) {
      const emptyMsg = document.createElement('p');
      emptyMsg.className = 'column-empty';
      emptyMsg.textContent = hasActiveFilter
        ? 'Nenhum cartão compatível nesta etapa'
        : 'Nenhum cartão nesta etapa';
      cardsList.appendChild(emptyMsg);
    } else {
      visibleColCards.forEach((card, index) => {
        cardsList.appendChild(
          createCardElement({
            card,
            columns: board.columns,
            todayISO,
            lastColumnId,
            indexInColumn: index,
            totalInColumn: visibleColCards.length,
            hasActiveFilter,
            onMoveCard,
            onReorderCard,
            onOpenCardDetails,
          }),
        );
      });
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

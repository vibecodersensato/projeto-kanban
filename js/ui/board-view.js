import {
  filterCards,
  formatDueDateBR,
  getDueStatus,
} from '../domain/board-service.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

let activeCardMenuState = null;
let activeActionMoveCleanup = null;

function animateCardActionMove({
  article,
  card,
  direction = null,
  targetColumnId = null,
  columnsContainer,
  mobileTabsContainer,
  onSyncMobileColumn,
  onCommit,
}) {
  if (activeActionMoveCleanup) {
    activeActionMoveCleanup();
    activeActionMoveCleanup = null;
  }

  const reducedMotion = window.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  if (reducedMotion || !article?.isConnected || !columnsContainer) {
    onCommit();
    return;
  }

  const originSection = article.closest('.column-track[data-column-id]');
  const originList = article.closest('.column-cards');
  if (!originSection || !originList) {
    onCommit();
    return;
  }

  const startRect = article.getBoundingClientRect();
  if (startRect.width === 0 || startRect.height === 0) {
    onCommit();
    return;
  }

  let targetList = originList;
  let targetSection = originSection;

  if (targetColumnId && targetColumnId !== card.columnId) {
    targetSection = columnsContainer.querySelector(
      `.column-track[data-column-id="${CSS.escape(targetColumnId)}"]`,
    );
    targetList = targetSection?.querySelector('.column-cards') ?? null;
    if (!targetSection || !targetList) {
      onCommit();
      return;
    }

    if (targetSection.classList.contains('is-mobile-hidden')) {
      if (mobileTabsContainer) {
        for (const tab of mobileTabsContainer.querySelectorAll(
          '.mobile-tab-btn[data-mobile-tab-column-id]',
        )) {
          const isTarget = tab.dataset.mobileTabColumnId === targetColumnId;
          tab.setAttribute('aria-selected', String(isTarget));
          tab.classList.toggle('is-drop-target', isTarget);
        }
      }
      for (const sec of columnsContainer.querySelectorAll(
        '.column-track[data-column-id]',
      )) {
        sec.classList.toggle(
          'is-mobile-hidden',
          sec.dataset.columnId !== targetColumnId,
        );
      }
      onSyncMobileColumn?.(targetColumnId);
    }

    targetSection.classList.add('is-drop-target');
    const emptyMsg = targetList.querySelector('.column-empty');
    if (emptyMsg) {
      emptyMsg.hidden = true;
    }
  }

  const floatingEl = article.cloneNode(true);
  floatingEl.classList.add('is-drag-floating', 'is-action-moving');
  floatingEl.style.width = `${startRect.width}px`;
  floatingEl.style.height = `${startRect.height}px`;
  floatingEl.style.transform = `translate3d(${startRect.left}px, ${startRect.top}px, 0) rotate(1.2deg) scale(1.02)`;
  document.body.appendChild(floatingEl);

  const placeholderEl = document.createElement('div');
  placeholderEl.className = 'card-drop-placeholder is-opening';
  placeholderEl.setAttribute('aria-hidden', 'true');

  if (targetColumnId && targetColumnId !== card.columnId) {
    targetList.appendChild(placeholderEl);
  } else if (direction === 'up') {
    const prevCard = article.previousElementSibling;
    if (prevCard && prevCard.classList.contains('card-task')) {
      originList.insertBefore(placeholderEl, prevCard);
    } else {
      originList.insertBefore(placeholderEl, article);
    }
  } else if (direction === 'down') {
    const nextCard = article.nextElementSibling;
    if (nextCard && nextCard.classList.contains('card-task')) {
      nextCard.after(placeholderEl);
    } else {
      originList.appendChild(placeholderEl);
    }
  }

  article.classList.add('is-drag-source-hidden');

  // Força o estado inicial antes de abrir o espaço e mover o cartão flutuante
  void placeholderEl.offsetHeight;
  placeholderEl.classList.add('is-open');

  let finished = false;
  let timerId = null;

  const cleanup = (shouldCommit = false) => {
    if (finished) {
      return;
    }
    finished = true;
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    floatingEl.remove();
    placeholderEl.remove();
    targetSection.classList.remove('is-drop-target');
    if (mobileTabsContainer) {
      for (const tab of mobileTabsContainer.querySelectorAll(
        '.mobile-tab-btn.is-drop-target',
      )) {
        tab.classList.remove('is-drop-target');
      }
    }
    article.classList.remove('is-drag-source-hidden');
    if (activeActionMoveCleanup === cancelCleanup) {
      activeActionMoveCleanup = null;
    }
    if (shouldCommit) {
      onCommit();
    }
  };

  const cancelCleanup = () => cleanup(false);
  activeActionMoveCleanup = cancelCleanup;

  requestAnimationFrame(() => {
    if (finished) {
      return;
    }
    placeholderEl.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    const targetRect = placeholderEl.getBoundingClientRect();
    const destX = targetRect.left || startRect.left;
    const destY = targetRect.top || startRect.top;
    floatingEl.style.transform = `translate3d(${destX}px, ${destY}px, 0) rotate(0deg) scale(1)`;
    timerId = setTimeout(() => cleanup(true), 290);
  });
}

function closeActiveCardMenu({ restoreFocus = false } = {}) {
  if (!activeCardMenuState) {
    return;
  }
  const { anchorBtn, menuEl, backdropEl, cleanup } = activeCardMenuState;
  activeCardMenuState = null;
  cleanup();
  menuEl.remove();
  backdropEl.remove();
  anchorBtn?.setAttribute('aria-expanded', 'false');
  if (restoreFocus && anchorBtn?.isConnected) {
    anchorBtn.focus();
  }
}

function toggleCardActionMenu({
  anchorBtn,
  article,
  card,
  columns,
  indexInColumn,
  totalInColumn,
  hasActiveFilter,
  columnsContainer,
  mobileTabsContainer,
  onSyncMobileColumn,
  onOpenCardDetails,
  onReorderCard,
  onMoveCard,
}) {
  if (activeCardMenuState?.cardId === card.id) {
    closeActiveCardMenu();
    return;
  }

  closeActiveCardMenu();

  const backdropEl = document.createElement('div');
  backdropEl.className = 'card-menu-backdrop';

  const menuEl = document.createElement('div');
  menuEl.className = 'card-context-menu';
  menuEl.setAttribute('role', 'menu');
  menuEl.setAttribute('aria-label', `Ações do cartão "${card.title}"`);

  const isSheet =
    document.documentElement.dataset.inputMode === 'touch' ||
    window.matchMedia?.('(pointer: coarse)').matches ||
    window.innerWidth <= 768;

  if (isSheet) {
    menuEl.classList.add('is-sheet');
    const header = document.createElement('div');
    header.className = 'card-context-menu-header';
    header.textContent = card.title;
    menuEl.appendChild(header);
  }

  function addMenuItem(label, onSelect, disabled = false) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'button-ghost card-context-menu-item';
    btn.setAttribute('role', 'menuitem');
    btn.textContent = label;
    btn.disabled = disabled;
    btn.addEventListener('click', () => {
      closeActiveCardMenu();
      onSelect();
    });
    menuEl.appendChild(btn);
  }

  addMenuItem('✎ Abrir detalhes', () => onOpenCardDetails(card.id));
  addMenuItem(
    '↑ Subir na coluna',
    () =>
      animateCardActionMove({
        article,
        card,
        direction: 'up',
        columnsContainer,
        mobileTabsContainer,
        onSyncMobileColumn,
        onCommit: () => onReorderCard(card.id, { direction: 'up' }),
      }),
    hasActiveFilter || indexInColumn === 0,
  );
  addMenuItem(
    '↓ Descer na coluna',
    () =>
      animateCardActionMove({
        article,
        card,
        direction: 'down',
        columnsContainer,
        mobileTabsContainer,
        onSyncMobileColumn,
        onCommit: () => onReorderCard(card.id, { direction: 'down' }),
      }),
    hasActiveFilter || indexInColumn >= totalInColumn - 1,
  );

  const currentColIndex = columns.findIndex((col) => col.id === card.columnId);
  const otherColumns = columns.filter((col) => col.id !== card.columnId);
  if (otherColumns.length > 0) {
    const sep = document.createElement('hr');
    sep.className = 'divider';
    menuEl.appendChild(sep);

    for (const col of otherColumns) {
      const targetColIndex = columns.findIndex((item) => item.id === col.id);
      const arrow =
        currentColIndex !== -1 && targetColIndex < currentColIndex ? '←' : '→';
      addMenuItem(`${arrow} Mover para ${col.name}`, () =>
        animateCardActionMove({
          article,
          card,
          targetColumnId: col.id,
          columnsContainer,
          mobileTabsContainer,
          onSyncMobileColumn,
          onCommit: () => onMoveCard(card.id, col.id),
        }),
      );
    }
  }

  document.body.append(backdropEl, menuEl);
  anchorBtn.setAttribute('aria-expanded', 'true');

  if (!isSheet) {
    const pad = 12;
    const anchorRect = anchorBtn.getBoundingClientRect();
    const menuRect = menuEl.getBoundingClientRect();

    let left = anchorRect.right - menuRect.width;
    if (left < pad) {
      left = Math.min(anchorRect.left, window.innerWidth - menuRect.width - pad);
    }
    left = Math.max(pad, Math.min(left, window.innerWidth - menuRect.width - pad));

    let top = anchorRect.bottom + 6;
    if (top + menuRect.height > window.innerHeight - pad) {
      const above = anchorRect.top - menuRect.height - 6;
      top =
        above >= pad
          ? above
          : Math.max(pad, window.innerHeight - menuRect.height - pad);
    }

    menuEl.style.left = `${Math.round(left)}px`;
    menuEl.style.top = `${Math.round(top)}px`;
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeActiveCardMenu({ restoreFocus: true });
    }
  };
  const handleResize = () => closeActiveCardMenu();

  backdropEl.addEventListener('click', () => closeActiveCardMenu());
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('resize', handleResize);

  activeCardMenuState = {
    cardId: card.id,
    anchorBtn,
    menuEl,
    backdropEl,
    cleanup: () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    },
  };
}

function createCardActionIcon(kind) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('card-action-svg');

  if (kind === 'details') {
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');

    const line = document.createElementNS(SVG_NS, 'path');
    line.setAttribute('d', 'M12 20h9');
    const pen = document.createElementNS(SVG_NS, 'path');
    pen.setAttribute('d', 'M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z');
    svg.append(line, pen);
    return svg;
  }

  svg.setAttribute('fill', 'currentColor');
  for (const cx of ['5', '12', '19']) {
    const dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('cx', cx);
    dot.setAttribute('cy', '12');
    dot.setAttribute('r', '1.8');
    svg.appendChild(dot);
  }
  return svg;
}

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
  row.className = 'card-tag-dots';

  for (const tag of tags) {
    const dot = document.createElement('span');
    dot.className = `tag-dot tag-dot--${tag.color || 'blue'}`;
    dot.setAttribute('role', 'img');
    dot.setAttribute('aria-label', `Etiqueta: ${tag.name}`);
    dot.title = tag.name;
    row.appendChild(dot);
  }

  return row;
}

function createCardDragController({
  card,
  article,
  dragHandle,
  indexInColumn,
  hasActiveFilter,
  columnsContainer,
  mobileTabsContainer,
  onSyncMobileColumn,
  onMoveCard,
  onReorderCard,
  onOpenCardDetails,
}) {
  const DRAG_THRESHOLD_PX = 5;
  const TAB_DWELL_MS = 450;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let session = null;
  let rafId = null;
  let latestX = 0;
  let latestY = 0;
  let hoveredTabId = null;
  let tabDwellTimer = null;
  let suppressClick = false;

  function setEmptyMessageHidden(cardsList, hidden) {
    const emptyMsg = cardsList?.querySelector('.column-empty');
    if (emptyMsg) {
      emptyMsg.hidden = hidden;
    }
  }

  function clearDropTargets() {
    for (const col of columnsContainer.querySelectorAll('.column-track.is-drop-target')) {
      col.classList.remove('is-drop-target');
    }
  }

  function clearTabHover() {
    if (tabDwellTimer !== null) {
      clearTimeout(tabDwellTimer);
      tabDwellTimer = null;
    }
    hoveredTabId = null;
    if (mobileTabsContainer) {
      for (const tab of mobileTabsContainer.querySelectorAll('.mobile-tab-btn.is-drop-target')) {
        tab.classList.remove('is-drop-target');
      }
    }
  }

  function switchMobileColumnDuringDrag(colId) {
    if (mobileTabsContainer) {
      for (const tab of mobileTabsContainer.querySelectorAll('.mobile-tab-btn[data-mobile-tab-column-id]')) {
        tab.setAttribute('aria-selected', String(tab.dataset.mobileTabColumnId === colId));
      }
    }
    for (const section of columnsContainer.querySelectorAll('.column-track[data-column-id]')) {
      section.classList.toggle('is-mobile-hidden', section.dataset.columnId !== colId);
    }
    onSyncMobileColumn?.(colId);

    if (session?.active && session.placeholderEl) {
      const targetSection = columnsContainer.querySelector(
        `.column-track[data-column-id="${CSS.escape(colId)}"]`,
      );
      const cardsList = targetSection?.querySelector('.column-cards');
      if (cardsList) {
        const prevList = session.placeholderEl.parentElement;
        if (prevList && prevList !== cardsList) {
          setEmptyMessageHidden(prevList, false);
        }
        setEmptyMessageHidden(cardsList, true);
        cardsList.appendChild(session.placeholderEl);
      }
    }
  }

  function cleanup(restoreOriginColumn = false) {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    clearTabHover();
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
    window.removeEventListener('pointercancel', handlePointerCancel);
    window.removeEventListener('keydown', handleKeyDown);

    if (session?.active) {
      if (session.placeholderEl?.parentElement) {
        setEmptyMessageHidden(session.placeholderEl.parentElement, false);
        session.placeholderEl.remove();
      }
      session.floatingEl?.remove();
      article.classList.remove('is-drag-source-hidden', 'is-dragging');
      document.body.classList.remove('is-card-dragging');
      clearDropTargets();
      if (restoreOriginColumn && session.switchedColumn) {
        switchMobileColumnDuringDrag(card.columnId);
      }
    }
    session = null;
  }

  function activateDrag(clientX, clientY) {
    closeActiveCardMenu();
    suppressClick = true;
    const rect = article.getBoundingClientRect();
    const offsetX = clientX - rect.left;
    const offsetY = clientY - rect.top;

    const floatingEl = article.cloneNode(true);
    floatingEl.classList.add('is-drag-floating');
    floatingEl.setAttribute('aria-hidden', 'true');
    floatingEl.style.width = `${rect.width}px`;
    const tilt = reducedMotion ? 0 : 1.5;
    floatingEl.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0) rotate(${tilt}deg)`;
    document.body.appendChild(floatingEl);

    const placeholderEl = document.createElement('div');
    placeholderEl.className = 'card-drop-placeholder';
    placeholderEl.setAttribute('aria-hidden', 'true');

    article.parentElement?.insertBefore(placeholderEl, article);
    article.classList.add('is-drag-source-hidden');
    document.body.classList.add('is-card-dragging');

    session.active = true;
    session.offsetX = offsetX;
    session.offsetY = offsetY;
    session.floatingEl = floatingEl;
    session.placeholderEl = placeholderEl;
    session.tilt = tilt;
  }

  function updateDragFrame() {
    rafId = null;
    if (!session?.active) {
      return;
    }

    const x = latestX - session.offsetX;
    const y = latestY - session.offsetY;
    session.floatingEl.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${session.tilt}deg)`;

    const hit = document.elementFromPoint(latestX, latestY);
    const targetTab = hit?.closest?.('.mobile-tab-btn[data-mobile-tab-column-id]');

    if (targetTab) {
      clearDropTargets();
      const tabColId = targetTab.dataset.mobileTabColumnId;
      if (hoveredTabId !== tabColId) {
        clearTabHover();
        hoveredTabId = tabColId;
        targetTab.classList.add('is-drop-target');

        if (targetTab.getAttribute('aria-selected') !== 'true') {
          tabDwellTimer = setTimeout(() => {
            tabDwellTimer = null;
            if (session?.active && hoveredTabId === tabColId) {
              session.switchedColumn = true;
              switchMobileColumnDuringDrag(tabColId);
            }
          }, TAB_DWELL_MS);
        }
      }
      return;
    }

    clearTabHover();
    const targetSection = hit?.closest?.('[data-column-id]');
    clearDropTargets();

    if (!targetSection) {
      return;
    }

    const targetColumnId = targetSection.dataset.columnId;
    if (targetColumnId !== card.columnId) {
      targetSection.classList.add('is-drop-target');
    }

    const cardsList = targetSection.querySelector('.column-cards');
    if (!cardsList) {
      return;
    }

    const prevList = session.placeholderEl.parentElement;
    if (hasActiveFilter) {
      if (targetColumnId === card.columnId) {
        return;
      }
      if (prevList && prevList !== cardsList) {
        setEmptyMessageHidden(prevList, false);
      }
      setEmptyMessageHidden(cardsList, true);
      cardsList.appendChild(session.placeholderEl);
      return;
    }

    const visibleCards = Array.from(
      cardsList.querySelectorAll('.card-task:not(.is-drag-source-hidden):not(.is-drag-floating)'),
    );
    let insertBeforeEl = null;
    for (const candidate of visibleCards) {
      const rect = candidate.getBoundingClientRect();
      if (latestY < rect.top + rect.height / 2) {
        insertBeforeEl = candidate;
        break;
      }
    }

    if (prevList && prevList !== cardsList) {
      setEmptyMessageHidden(prevList, false);
    }
    setEmptyMessageHidden(cardsList, true);

    if (insertBeforeEl) {
      if (session.placeholderEl.nextSibling !== insertBeforeEl) {
        cardsList.insertBefore(session.placeholderEl, insertBeforeEl);
      }
    } else if (cardsList.lastElementChild !== session.placeholderEl) {
      cardsList.appendChild(session.placeholderEl);
    }
  }

  function handlePointerMove(event) {
    if (!session || event.pointerId !== session.pointerId) {
      return;
    }
    latestX = event.clientX;
    latestY = event.clientY;

    if (!session.active) {
      if (Math.hypot(latestX - session.startX, latestY - session.startY) < DRAG_THRESHOLD_PX) {
        return;
      }
      activateDrag(latestX, latestY);
    }

    if (rafId === null) {
      rafId = requestAnimationFrame(updateDragFrame);
    }
  }

  function handlePointerUp(event) {
    if (!session || event.pointerId !== session.pointerId) {
      return;
    }

    if (!session.active) {
      cleanup();
      return;
    }

    requestAnimationFrame(() => {
      suppressClick = false;
    });

    const droppedTabColId = hoveredTabId;
    if (droppedTabColId) {
      cleanup();
      if (droppedTabColId !== card.columnId) {
        onMoveCard(card.id, droppedTabColId);
      }
      return;
    }

    const placeholderParent = session.placeholderEl.parentElement;
    const targetSection = placeholderParent?.closest?.('[data-column-id]');
    const targetColumnId = targetSection?.dataset.columnId;

    let targetIndex = 0;
    if (placeholderParent) {
      for (const child of placeholderParent.children) {
        if (child === session.placeholderEl) {
          break;
        }
        if (
          child.classList.contains('card-task') &&
          !child.classList.contains('is-drag-source-hidden')
        ) {
          targetIndex += 1;
        }
      }
    }

    cleanup();

    if (!targetColumnId) {
      return;
    }

    if (targetColumnId === card.columnId) {
      if (!hasActiveFilter && targetIndex !== indexInColumn) {
        onReorderCard(card.id, { targetIndex });
      }
      return;
    }

    if (hasActiveFilter) {
      onMoveCard(card.id, targetColumnId);
    } else {
      onMoveCard(card.id, targetColumnId, { targetIndex });
    }
  }

  function handlePointerCancel(event) {
    if (session && event.pointerId === session.pointerId) {
      cleanup(true);
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape' && session) {
      event.preventDefault();
      cleanup(true);
    }
  }

  function startSession(event, immediate) {
    if (session) {
      cleanup();
    }
    latestX = event.clientX;
    latestY = event.clientY;
    session = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
    };

    if (immediate) {
      activateDrag(event.clientX, event.clientY);
    }

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    window.addEventListener('keydown', handleKeyDown);
  }

  dragHandle.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const isTouch = event.pointerType === 'touch' || event.pointerType === 'pen';
    startSession(event, isTouch);
  });

  article.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      return;
    }
    if (event.button !== 0) {
      return;
    }
    if (event.target.closest('button, a, select, input, textarea, [role="menuitem"]')) {
      return;
    }
    startSession(event, false);
  });

  article.addEventListener('click', (event) => {
    if (suppressClick) {
      return;
    }
    if (event.target.closest('button, a, select, input, textarea, [role="menuitem"]')) {
      return;
    }
    onOpenCardDetails(card.id);
  });
}

function createCardElement({
  card,
  columns,
  todayISO,
  lastColumnId,
  indexInColumn,
  totalInColumn,
  hasActiveFilter,
  columnsContainer,
  mobileTabsContainer,
  onSyncMobileColumn,
  onMoveCard,
  onReorderCard,
  onOpenCardDetails,
}) {
  const article = document.createElement('article');
  article.className = card.color
    ? `card-task card-task--color-${card.color}`
    : 'card-task';
  article.dataset.cardId = card.id;
  article.dataset.columnId = card.columnId;
  article.dataset.colIndex = String(indexInColumn);

  const headerRow = document.createElement('div');
  headerRow.className = 'card-header-row';

  const tagsRow = createTagsRow(card.tags);
  if (tagsRow) {
    headerRow.appendChild(tagsRow);
  } else {
    const spacer = document.createElement('span');
    spacer.className = 'card-header-spacer';
    headerRow.appendChild(spacer);
  }

  const headerActions = document.createElement('div');
  headerActions.className = 'card-header-actions';

  const dragHandle = document.createElement('button');
  dragHandle.type = 'button';
  dragHandle.className = 'button-ghost card-drag-handle';
  dragHandle.textContent = '⠿';
  dragHandle.title = 'Arrastar cartão';
  dragHandle.setAttribute('aria-label', `Arrastar cartão "${card.title}"`);

  createCardDragController({
    card,
    article,
    dragHandle,
    indexInColumn,
    hasActiveFilter,
    columnsContainer,
    mobileTabsContainer,
    onSyncMobileColumn,
    onMoveCard,
    onReorderCard,
    onOpenCardDetails,
  });

  const moreBtn = document.createElement('button');
  moreBtn.type = 'button';
  moreBtn.className = 'button-ghost card-icon-btn card-more-btn';
  moreBtn.title = 'Mais ações';
  moreBtn.setAttribute('aria-expanded', 'false');
  moreBtn.setAttribute('aria-haspopup', 'menu');
  moreBtn.setAttribute('aria-label', `Mais ações de "${card.title}"`);
  moreBtn.appendChild(createCardActionIcon('more'));
  moreBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleCardActionMenu({
      anchorBtn: moreBtn,
      article,
      card,
      columns,
      indexInColumn,
      totalInColumn,
      hasActiveFilter,
      columnsContainer,
      mobileTabsContainer,
      onSyncMobileColumn,
      onOpenCardDetails,
      onReorderCard,
      onMoveCard,
    });
  });

  headerActions.append(dragHandle, moreBtn);
  headerRow.appendChild(headerActions);
  article.appendChild(headerRow);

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
  onSyncMobileColumn = null,
  onSelectViewColumn = null,
  onOpenNewCard,
  onMoveCard,
  onReorderCard,
  onOpenCardDetails,
}) {
  if (!board) {
    return;
  }

  closeActiveCardMenu();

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
      tabBtn.dataset.mobileTabColumnId = col.id;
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
            columnsContainer,
            mobileTabsContainer,
            onSyncMobileColumn,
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

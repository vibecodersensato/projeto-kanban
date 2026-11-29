import {
  formatDueDateBR,
  getBoardDueSummary,
} from '../domain/board-service.js';

/**
 * Renderiza a lista de quadros no modal "Meus quadros".
 * @param {object} params
 */
export function renderBoardsList({
  container,
  boards,
  activeBoardId,
  todayISO = '',
  onSelectBoard,
  onRenameBoard,
  onReorderBoard,
  onDeleteBoard,
}) {
  container.innerHTML = '';

  boards.forEach((board, index) => {
    const row = document.createElement('div');
    row.className = 'manage-item-row';
    const lastColId = board.columns[board.columns.length - 1]?.id ?? null;
    const totalCards = board.cards.length;
    const doneCards = lastColId
      ? board.cards.filter((c) => c.columnId === lastColId).length
      : 0;
    const progressPct =
      totalCards > 0 ? Math.round((doneCards / totalCards) * 100) : 0;
    const { overdueCount } = todayISO
      ? getBoardDueSummary(board, todayISO)
      : { overdueCount: 0 };

    if (overdueCount > 0) {
      row.classList.add('has-overdue');
    } else if (board.id === activeBoardId) {
      row.classList.add('is-active-board');
    }

    const main = document.createElement('div');
    main.className = 'manage-item-main';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'input-field';
    nameInput.value = board.name;
    nameInput.maxLength = 55;
    nameInput.setAttribute('aria-label', `Nome do quadro ${board.name}`);

    const renameBtn = document.createElement('button');
    renameBtn.type = 'button';
    renameBtn.className = 'button-ghost';
    renameBtn.textContent = 'Renomear';
    renameBtn.addEventListener('click', () =>
      onRenameBoard(board.id, nameInput.value),
    );

    main.append(nameInput, renameBtn);

    const progressWrap = document.createElement('div');
    progressWrap.className = 'board-progress-wrap';

    const progressLabel = document.createElement('span');
    progressLabel.className = 'text-muted form-hint';
    const overdueText = overdueCount > 0 ? ` · ⚠ ${overdueCount} vencido(s)` : '';
    progressLabel.textContent = `${board.columns.length} colunas · Progresso: ${doneCards} de ${totalCards} (${progressPct}%)${overdueText}`;

    const track = document.createElement('div');
    track.className = 'board-progress-track';
    const fill = document.createElement('div');
    fill.className = 'board-progress-fill';
    fill.style.width = `${progressPct}%`;
    track.appendChild(fill);

    progressWrap.append(progressLabel, track);
    main.appendChild(progressWrap);

    const actions = document.createElement('div');
    actions.className = 'manage-item-actions';

    if (board.id === activeBoardId) {
      const activeBadge = document.createElement('span');
      activeBadge.className = 'badge-done';
      activeBadge.textContent = '✓ Ativo';
      actions.appendChild(activeBadge);
    } else {
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'button-primary';
      openBtn.textContent = 'Abrir';
      openBtn.addEventListener('click', () => onSelectBoard(board.id));
      actions.appendChild(openBtn);
    }

    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'button-ghost card-icon-btn';
    upBtn.textContent = '↑';
    upBtn.disabled = index === 0;
    upBtn.setAttribute('aria-label', `Subir quadro ${board.name}`);
    upBtn.addEventListener('click', () => onReorderBoard(board.id, 'up'));

    const downBtn = document.createElement('button');
    downBtn.type = 'button';
    downBtn.className = 'button-ghost card-icon-btn';
    downBtn.textContent = '↓';
    downBtn.disabled = index >= boards.length - 1;
    downBtn.setAttribute('aria-label', `Descer quadro ${board.name}`);
    downBtn.addEventListener('click', () => onReorderBoard(board.id, 'down'));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'button-ghost button-danger';
    deleteBtn.textContent = 'Excluir';
    deleteBtn.disabled = boards.length <= 1;
    deleteBtn.setAttribute('aria-label', `Excluir quadro ${board.name}`);
    deleteBtn.addEventListener('click', () => onDeleteBoard(board));

    actions.append(upBtn, downBtn, deleteBtn);
    row.append(main, actions);
    container.appendChild(row);
  });
}

/**
 * Renderiza a lista de colunas no modal "Gerenciar colunas".
 * @param {object} params
 */
export function renderColumnsList({
  container,
  board,
  onRenameColumn,
  onSetColumnLimit,
  onReorderColumn,
  onRequestDeleteColumn,
}) {
  container.innerHTML = '';
  if (!board) {
    return;
  }

  board.columns.forEach((col, index) => {
    const row = document.createElement('div');
    row.className = 'manage-item-row';

    const main = document.createElement('div');
    main.className = 'manage-item-main';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'input-field';
    nameInput.value = col.name;
    nameInput.maxLength = 55;
    nameInput.setAttribute('aria-label', `Nome da coluna ${col.name}`);

    const renameBtn = document.createElement('button');
    renameBtn.type = 'button';
    renameBtn.className = 'button-ghost';
    renameBtn.textContent = 'Salvar nome';
    renameBtn.addEventListener('click', () =>
      onRenameColumn(col.id, nameInput.value),
    );

    const limitInput = document.createElement('input');
    limitInput.type = 'number';
    limitInput.min = '1';
    limitInput.className = 'input-field manage-limit-input';
    limitInput.value = typeof col.limit === 'number' ? String(col.limit) : '';
    limitInput.placeholder = 'Limite';
    limitInput.setAttribute('aria-label', `Limite da coluna ${col.name}`);

    const limitBtn = document.createElement('button');
    limitBtn.type = 'button';
    limitBtn.className = 'button-ghost';
    limitBtn.textContent = 'Definir limite';
    limitBtn.addEventListener('click', () =>
      onSetColumnLimit(col.id, limitInput.value),
    );

    main.append(nameInput, renameBtn, limitInput, limitBtn);

    const actions = document.createElement('div');
    actions.className = 'manage-item-actions';

    const leftBtn = document.createElement('button');
    leftBtn.type = 'button';
    leftBtn.className = 'button-ghost card-icon-btn';
    leftBtn.textContent = '←';
    leftBtn.disabled = index === 0;
    leftBtn.setAttribute('aria-label', `Mover coluna ${col.name} para esquerda`);
    leftBtn.addEventListener('click', () => onReorderColumn(col.id, 'left'));

    const rightBtn = document.createElement('button');
    rightBtn.type = 'button';
    rightBtn.className = 'button-ghost card-icon-btn';
    rightBtn.textContent = '→';
    rightBtn.disabled = index >= board.columns.length - 1;
    rightBtn.setAttribute('aria-label', `Mover coluna ${col.name} para direita`);
    rightBtn.addEventListener('click', () => onReorderColumn(col.id, 'right'));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'button-ghost button-danger';
    deleteBtn.textContent = 'Excluir';
    deleteBtn.disabled = board.columns.length <= 1;
    deleteBtn.setAttribute('aria-label', `Excluir coluna ${col.name}`);
    deleteBtn.addEventListener('click', () => onRequestDeleteColumn(col));

    actions.append(leftBtn, rightBtn, deleteBtn);
    row.append(main, actions);
    container.appendChild(row);
  });
}

/**
 * Renderiza os cartões arquivados do quadro ativo.
 * @param {object} params
 */
export function renderArchiveList({ container, archivedCards, onRestoreCard }) {
  container.innerHTML = '';
  const list = Array.isArray(archivedCards) ? archivedCards : [];

  if (list.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'column-empty';
    empty.textContent = 'Nenhum cartão arquivado neste quadro.';
    container.appendChild(empty);
    return;
  }

  for (const card of list) {
    const row = document.createElement('div');
    row.className = 'manage-item-row';

    const main = document.createElement('div');
    main.className = 'manage-item-main';

    const title = document.createElement('strong');
    title.textContent = card.title;
    main.appendChild(title);

    if (card.archivedAt) {
      const dateText = document.createElement('span');
      dateText.className = 'text-muted form-hint';
      dateText.textContent = `Arquivado em ${formatDueDateBR(card.archivedAt)}`;
      main.appendChild(dateText);
    }

    const actions = document.createElement('div');
    actions.className = 'manage-item-actions';

    const restoreBtn = document.createElement('button');
    restoreBtn.type = 'button';
    restoreBtn.className = 'button-primary';
    restoreBtn.textContent = 'Restaurar';
    restoreBtn.addEventListener('click', () => onRestoreCard(card.id));
    actions.appendChild(restoreBtn);

    row.append(main, actions);
    container.appendChild(row);
  }
}

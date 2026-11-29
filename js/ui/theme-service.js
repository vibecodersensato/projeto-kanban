import { THEME_STORAGE_KEY } from '../domain/storage-service.js';

/**
 * Resolve o tema inicial considerando preferência salva ou preferência do sistema.
 * @param {Storage|null|undefined} storage
 * @returns {'light'|'dark'}
 */
export function resolveInitialTheme(storage) {
  try {
    const saved = storage?.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignora falha de leitura de tema no armazenamento local
  }

  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }

  return 'light';
}

/**
 * Aplica o tema no documento e atualiza o botão alternador.
 * @param {'light'|'dark'} theme
 * @param {HTMLButtonElement|null} toggleBtn
 */
export function applyTheme(theme, toggleBtn) {
  document.documentElement.setAttribute('data-theme', theme);
  if (toggleBtn) {
    const isDark = theme === 'dark';
    toggleBtn.setAttribute('aria-pressed', String(isDark));
    toggleBtn.textContent = isDark ? 'Tema claro' : 'Tema escuro';
  }
}

/**
 * Inicializa o alternador de tema claro/escuro.
 * @param {HTMLButtonElement|null} toggleBtn
 * @param {Storage|null|undefined} storage
 */
export function initTheme(toggleBtn, storage) {
  let currentTheme = resolveInitialTheme(storage);
  applyTheme(currentTheme, toggleBtn);

  if (!toggleBtn) {
    return;
  }

  toggleBtn.addEventListener('click', () => {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(currentTheme, toggleBtn);
    try {
      storage?.setItem(THEME_STORAGE_KEY, currentTheme);
    } catch {
      // Falha silenciosa apenas para preferência visual
    }
  });
}

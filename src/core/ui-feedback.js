/**
 * Utilitários centralizados de UX e feedback visual:
 * - withButtonLock / lockButton: proteção contra clique duplo/ansioso
 * - showToast: notificações não-intrusivas
 * - renderSkeleton: loaders animados
 * - openModal / closeModal: modal universal acessível
 */

/**
 * Executa uma ação assíncrona travando o botão imediatamente no primeiro clique,
 * exibindo spinner e texto de carregamento, impedindo envios duplicados.
 *
 * @param {HTMLButtonElement|null} btn
 * @param {Function} asyncFn
 * @param {string} loadingText
 * @returns {Promise<any>}
 */
export async function withButtonLock(btn, asyncFn, loadingText = 'Processando...') {
  if (!btn) {
    return asyncFn();
  }
  if (btn.dataset.locked === 'true' || btn.disabled) {
    return undefined;
  }

  const originalHtml = btn.innerHTML;
  const originalWidth = btn.offsetWidth;

  btn.dataset.locked = 'true';
  btn.disabled = true;
  btn.classList.add('is-loading');
  if (originalWidth > 0) {
    btn.style.minWidth = `${originalWidth}px`;
  }
  btn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>${escapeHtml(loadingText)}</span>`;

  try {
    return await asyncFn();
  } finally {
    btn.dataset.locked = 'false';
    btn.disabled = false;
    btn.classList.remove('is-loading');
    btn.style.minWidth = '';
    btn.innerHTML = originalHtml;
  }
}

export const lockButton = withButtonLock;

/**
 * Exibe um toast não-intrusivo no canto da tela.
 * @param {string} message
 * @param {'info'|'success'|'warning'|'error'} type
 * @param {number} duration
 */
export function showToast(message, type = 'info', duration = 4200) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const icons = {
    success: '✔',
    error: '✖',
    warning: '⚠',
    info: '⚡',
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `
    <span class="toast-icon" aria-hidden="true">${icons[type] || icons.info}</span>
    <span class="toast-msg">${escapeHtml(message)}</span>
    <button class="toast-close" type="button" aria-label="Fechar aviso">&times;</button>
  `;

  const removeToast = () => {
    toast.classList.add('toast-leaving');
    setTimeout(() => toast.remove(), 220);
  };

  toast.querySelector('.toast-close')?.addEventListener('click', removeToast);
  container.appendChild(toast);

  if (duration > 0) {
    setTimeout(removeToast, duration);
  }
}

/**
 * Gera HTML de Skeleton Loaders animados para estados de carregamento.
 * @param {'card'|'table'|'profile'|'list'} type
 * @param {number} count
 * @returns {string}
 */
export function renderSkeleton(type = 'card', count = 3) {
  if (type === 'profile') {
    return `
      <div class="skeleton-profile-wrap">
        <div class="skeleton skeleton-avatar"></div>
        <div class="skeleton-lines">
          <div class="skeleton skeleton-line w-70"></div>
          <div class="skeleton skeleton-line w-45"></div>
        </div>
      </div>
    `;
  }

  if (type === 'table') {
    const rows = Array.from({ length: count })
      .map(
        () => `
        <div class="skeleton-table-row">
          <div class="skeleton skeleton-line w-15"></div>
          <div class="skeleton skeleton-line w-45"></div>
          <div class="skeleton skeleton-line w-20"></div>
        </div>`
      )
      .join('');
    return `<div class="skeleton-table">${rows}</div>`;
  }

  if (type === 'list') {
    return Array.from({ length: count })
      .map(
        () => `
        <div class="skeleton-list-item">
          <div class="skeleton skeleton-line w-70"></div>
          <div class="skeleton skeleton-line w-45"></div>
        </div>`
      )
      .join('');
  }

  const cards = Array.from({ length: count })
    .map(
      () => `
      <div class="card skeleton-card">
        <div class="skeleton skeleton-thumb"></div>
        <div class="skeleton skeleton-line w-70"></div>
        <div class="skeleton skeleton-line w-90"></div>
        <div class="skeleton skeleton-line w-45"></div>
      </div>`
    )
    .join('');

  return `<div class="cards-grid">${cards}</div>`;
}

/**
 * Abre o modal universal da aplicação.
 * @param {{ title: string, bodyHtml: string, onMount?: Function }} options
 */
export function openModal({ title, bodyHtml, onMount }) {
  const root = document.getElementById('modal-root');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  if (!root || !titleEl || !bodyEl) return;

  titleEl.textContent = title;
  bodyEl.innerHTML = bodyHtml;
  root.classList.remove('hidden');
  document.body.classList.add('modal-open');

  if (typeof onMount === 'function') {
    onMount(bodyEl);
  }
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  const bodyEl = document.getElementById('modal-body');
  if (!root) return;
  root.classList.add('hidden');
  document.body.classList.remove('modal-open');
  if (bodyEl) bodyEl.innerHTML = '';
}

export function initModalHandlers() {
  const root = document.getElementById('modal-root');
  const closeBtn = document.getElementById('modal-close-btn');

  closeBtn?.addEventListener('click', closeModal);
  root?.addEventListener('click', (e) => {
    if (e.target === root) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root && !root.classList.contains('hidden')) {
      closeModal();
    }
  });
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Roteador SPA por hash (#home, #ferramentas, #videos, #questoes, #ranking, #loja).
 */

const ROUTE_TITLES = {
  home: 'Início',
  ferramentas: 'Ferramentas Técnicas',
  videos: 'Videoaulas',
  questoes: 'Simulado & Questões',
  ranking: 'Ranking Semanal',
  loja: 'Loja & Plano PRO',
};

let currentRoute = 'home';
let routeChangeHandler = null;

export function getCurrentRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  const base = raw.split('?')[0];
  return ROUTE_TITLES[base] ? base : 'home';
}

export function navigateTo(route) {
  const target = ROUTE_TITLES[route] ? route : 'home';
  if (window.location.hash !== `#${target}`) {
    window.location.hash = `#${target}`;
  } else {
    handleRouteChange();
  }
}

export function initRouter(onRouteChange) {
  routeChangeHandler = onRouteChange;
  window.addEventListener('hashchange', handleRouteChange);
  handleRouteChange();
}

export function handleRouteChange() {
  currentRoute = getCurrentRoute();

  // Atualiza título da topbar
  const titleEl = document.getElementById('page-title');
  if (titleEl) {
    titleEl.textContent = ROUTE_TITLES[currentRoute] || 'Início';
  }

  // Atualiza estado ativo na sidebar e na barra inferior mobile
  document.querySelectorAll('[data-route]').forEach((el) => {
    const isActive = el.getAttribute('data-route') === currentRoute;
    el.classList.toggle('active', isActive);
    if (isActive) {
      el.setAttribute('aria-current', 'page');
    } else {
      el.removeAttribute('aria-current');
    }
  });

  // Fecha drawer mobile ao navegar
  closeMobileDrawer();

  if (typeof routeChangeHandler === 'function') {
    routeChangeHandler(currentRoute);
  }
}

export function closeMobileDrawer() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('drawer-backdrop');
  sidebar?.classList.remove('open');
  backdrop?.classList.add('hidden');
}

export function initDrawerControls() {
  const openBtn = document.getElementById('open-drawer-btn');
  const closeBtn = document.getElementById('close-drawer-btn');
  const backdrop = document.getElementById('drawer-backdrop');
  const sidebar = document.getElementById('sidebar');

  openBtn?.addEventListener('click', () => {
    sidebar?.classList.add('open');
    backdrop?.classList.remove('hidden');
  });

  closeBtn?.addEventListener('click', closeMobileDrawer);
  backdrop?.addEventListener('click', closeMobileDrawer);
}

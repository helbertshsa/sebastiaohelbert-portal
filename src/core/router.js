/**
 * Roteador SPA por hash (#home, #ferramentas, #ferramentas/<id>, #videos, #questoes, #ranking, #loja).
 */

const ROUTE_TITLES = {
  home: 'Início',
  ferramentas: 'Ferramentas',
  videos: 'Vídeos',
  questoes: 'Simulado & Questões',
  ranking: 'Ranking',
  loja: 'Loja & Plano PRO',
};

let currentRoute = 'home';
let routeChangeHandler = null;

export function getRouteInfo() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  const [pathPart] = raw.split('?');
  const [baseRaw, subRaw] = (pathPart || '').split('/');
  const base = (baseRaw || '').toLowerCase();
  return {
    route: ROUTE_TITLES[base] ? base : 'home',
    subRoute: subRaw ? decodeURIComponent(subRaw) : null,
  };
}

export function getCurrentRoute() {
  return getRouteInfo().route;
}

export function navigateTo(route, subRoute = null) {
  const target = ROUTE_TITLES[route] ? route : 'home';
  const nextHash = subRoute ? `#${target}/${encodeURIComponent(subRoute)}` : `#${target}`;
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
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
  const { route, subRoute } = getRouteInfo();
  currentRoute = route;

  const titleEl = document.getElementById('page-title');
  if (titleEl) {
    titleEl.textContent = ROUTE_TITLES[currentRoute] || 'Início';
  }

  document.querySelectorAll('[data-route]').forEach((el) => {
    const isActive = el.getAttribute('data-route') === currentRoute;
    el.classList.toggle('active', isActive);
    if (isActive) {
      el.setAttribute('aria-current', 'page');
    } else {
      el.removeAttribute('aria-current');
    }
  });

  closeMobileDrawer();

  if (typeof routeChangeHandler === 'function') {
    routeChangeHandler(currentRoute, subRoute);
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

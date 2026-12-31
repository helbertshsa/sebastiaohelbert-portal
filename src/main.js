import './styles/theme.css';
import { CONFIG, isSupabaseConfigured } from './config.js';
import {
  fetchOrSyncProfile,
  getSession,
  onAuthChange,
  signInWithGoogle,
  signOut,
} from './core/auth.js';
import { initDrawerControls, initRouter, navigateTo } from './core/router.js';
import { getCategories, getCategoryById, getToolById, getToolCategories, getTools, getVideos } from './core/registry.js';
import {
  escapeHtml,
  initModalHandlers,
  renderSkeleton,
  showToast,
  withButtonLock,
} from './core/ui-feedback.js';
import { renderQuizView } from './modules/quiz/quiz.js';
import { renderRankingView } from './modules/ranking/ranking.js';
import { renderStoreView } from './modules/store/store.js';

const appState = {
  user: null,
  profile: null,
  isPro: false,
  selectedToolId: 'ohm-calc',
  videoCategory: 'all',
  toolCategory: 'basicas',
};

const authGateEl = document.getElementById('auth-gate');
const appShellEl = document.getElementById('app-shell');
const appContentEl = document.getElementById('app-content');
const configBannerEl = document.getElementById('config-warning-banner');
const googleLoginBtn = document.getElementById('google-login-btn');
const logoutBtn = document.getElementById('logout-btn');
const sidebarUserBox = document.getElementById('sidebar-user-box');
const proStatusPill = document.getElementById('pro-status-pill');
const waSidebarLink = document.getElementById('whatsapp-sidebar-link');

function updateWhatsAppLinks() {
  if (waSidebarLink) {
    waSidebarLink.href = CONFIG.WHATSAPP_GROUP_URL;
  }
}

function renderUserBox() {
  if (!appState.user) return;
  const name = appState.profile?.full_name || appState.user.email || 'Técnico';
  const avatar = appState.profile?.avatar_url || '/assets/favicon.svg';

  sidebarUserBox.innerHTML = `
    <div class="user-mini">
      <img class="user-avatar" src="${escapeHtml(avatar)}" alt="${escapeHtml(name)}" />
      <div class="user-meta">
        <strong>${escapeHtml(name)}</strong>
        <small>${escapeHtml(appState.user.email || '')}</small>
      </div>
    </div>
  `;

  if (proStatusPill) {
    proStatusPill.className = appState.isPro ? 'badge badge-amber' : 'badge badge-muted';
    proStatusPill.textContent = appState.isPro ? '⚡ MEMBRO PRO' : 'PLANO GRATUITO';
  }
}

function renderProLockCard(title, description) {
  return `
    <div class="pro-lock-overlay">
      <span class="badge badge-amber">🔒 CONTEÚDO PRO</span>
      <h4 style="margin:0;">${escapeHtml(title)}</h4>
      <p class="text-muted" style="margin:0; font-size:0.88rem; max-width:420px;">${escapeHtml(description)}</p>
      <button class="btn btn-primary btn-sm go-pro-btn" type="button">
        Desbloquear com Plano PRO
      </button>
    </div>
  `;
}

function bindGoProButtons(container) {
  container.querySelectorAll('.go-pro-btn').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo('loja'));
  });
}

function renderHomeView(container) {
  const categories = getCategories();
  const name = appState.profile?.full_name?.split(' ')[0] || 'Técnico';

  container.innerHTML = `
    <section class="hero-banner">
      <div>
        <span class="badge badge-amber">PORTAL TÉCNICO</span>
        <h2>Bem-vindo, ${escapeHtml(name)}! ⚡</h2>
        <p class="text-muted" style="margin:0; max-width:660px;">
          Explore ferramentas técnicas de engenharia e campo, vídeos por trilhas de conhecimento, simulados, nossa comunidade técnica e a loja oficial.
        </p>
      </div>
    </section>

    <div class="section-header">
      <div>
        <h3>Trilhas de Conhecimento</h3>
        <p class="section-subtitle">Conteúdo organizado por trilha para estudo e consulta rápida.</p>
      </div>
    </div>

    <div class="cards-grid" style="margin-bottom:24px;">
      ${categories
        .map(
          (cat) => `
        <article class="card">
          <span class="badge badge-cyan" style="align-self:flex-start;">${escapeHtml(cat.shortName)}</span>
          <h3 class="card-title">${escapeHtml(cat.name)}</h3>
          <p class="card-desc">${escapeHtml(cat.description)}</p>
          <button class="btn btn-ghost btn-sm" data-go="videos" type="button">Ver Vídeos da Trilha →</button>
        </article>
      `
        )
        .join('')}
    </div>

    <div class="card" style="background: linear-gradient(135deg, rgba(37,211,102,0.12), var(--bg-card)); border-color: rgba(37,211,102,0.35);">
      <div class="section-header" style="margin-bottom:0;">
        <div>
          <span class="wa-badge">CONTATO DIRETO WHATSAPP</span>
          <h3 style="margin:6px 0 4px;">Fale com Sebastião Helbert</h3>
          <p class="text-muted" style="margin:0;">Atendimento direto para dúvidas técnicas, suporte e informações sobre conteúdos.</p>
        </div>
        <a href="${escapeHtml(CONFIG.WHATSAPP_GROUP_URL)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">
          Falar no WhatsApp ↗
        </a>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.go));
  });
}

async function renderDedicatedToolPage(container, tool) {
  container.innerHTML = `
    <div class="section-header">
      <div>
        <button id="back-to-tools-btn" class="btn btn-ghost btn-sm" type="button" style="margin-bottom:10px;">
          ← Voltar para Ferramentas
        </button>
        <h2>${tool.icon} ${escapeHtml(tool.name)}</h2>
        <p class="section-subtitle">${escapeHtml(tool.description)}</p>
      </div>
      <span class="badge ${tool.isPro ? 'badge-amber' : 'badge-green'}">
        ${tool.isPro ? '🔒 PRO' : 'GRATUITA'}
      </span>
    </div>
    <div id="dedicated-tool-stage"></div>
  `;

  container.querySelector('#back-to-tools-btn')?.addEventListener('click', () => {
    navigateTo('ferramentas');
  });

  const stage = container.querySelector('#dedicated-tool-stage');
  if (tool.isPro && !appState.isPro) {
    stage.innerHTML = renderProLockCard(
      tool.name,
      'Esta ferramenta dedicada faz parte do Plano PRO. Assine para liberar todas as ferramentas avançadas.'
    );
    bindGoProButtons(stage);
    return;
  }

  if (typeof tool.load === 'function') {
    stage.innerHTML = renderSkeleton('card', 1);
    const mod = await tool.load();
    mod.renderTool(stage);
  } else {
    stage.innerHTML = `
      <div class="card">
        <p class="text-muted" style="margin:0;">
          Esta ferramenta avançada está em preparação na rota dedicada <code>#ferramentas/${escapeHtml(tool.id)}</code>.
        </p>
      </div>
    `;
  }
}

async function renderToolsView(container, subRoute = null) {
  if (subRoute) {
    const dedicatedTool = getToolById(subRoute);
    if (dedicatedTool) {
      await renderDedicatedToolPage(container, dedicatedTool);
      return;
    }
  }

  const toolCategories = getToolCategories();
  const tools = getTools(appState.toolCategory);
  const inlineTool = tools.find((t) => t.inlineOnGallery) || getToolById('ohm-calc');

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2>🛠️ Galeria de Ferramentas</h2>
        <p class="section-subtitle">Ferramentas práticas de cálculo e apoio técnico para bancada e campo.</p>
      </div>
    </div>

    <div class="filter-bar">
      ${toolCategories
        .map(
          (c) => `
        <button class="filter-chip ${appState.toolCategory === c.id ? 'active' : ''}" data-tcat="${escapeHtml(c.id)}" type="button">
          ${escapeHtml(c.label)}
        </button>`
        )
        .join('')}
      <button class="filter-chip ${appState.toolCategory === 'all' ? 'active' : ''}" data-tcat="all" type="button">Todas</button>
    </div>

    <div class="cards-grid" style="margin-bottom:24px;">
      ${tools
        .map(
          (tool) => `
        <article class="card">
          <div class="card-meta" style="justify-content:space-between;">
            <span class="badge ${tool.isPro ? 'badge-amber' : 'badge-green'}">
              ${tool.isPro ? '🔒 PRO' : 'GRATUITA'}
            </span>
            <span>${tool.icon}</span>
          </div>
          <h3 class="card-title">${escapeHtml(tool.name)}</h3>
          <p class="card-desc">${escapeHtml(tool.description)}</p>
          <button
            class="btn ${tool.inlineOnGallery ? 'btn-primary' : 'btn-secondary'} btn-sm open-tool-btn"
            data-tool="${escapeHtml(tool.id)}"
            data-dedicated="${tool.dedicatedRoute ? 'true' : 'false'}"
            type="button"
          >
            ${
              tool.dedicatedRoute
                ? tool.isPro && !appState.isPro
                  ? 'Ver Detalhes (PRO) →'
                  : 'Abrir Página Dedicada →'
                : 'Usar Nesta Página ↓'
            }
          </button>
        </article>
      `
        )
        .join('')}
    </div>

    <div id="active-tool-stage"></div>
  `;

  container.querySelectorAll('[data-tcat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.toolCategory = btn.dataset.tcat;
      renderToolsView(container);
    });
  });

  container.querySelectorAll('.open-tool-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const toolId = btn.dataset.tool;
      if (btn.dataset.dedicated === 'true') {
        navigateTo('ferramentas', toolId);
      } else {
        appState.selectedToolId = toolId;
        container.querySelector('#active-tool-stage')?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  const stage = container.querySelector('#active-tool-stage');
  if (inlineTool && typeof inlineTool.load === 'function') {
    stage.innerHTML = renderSkeleton('card', 1);
    const mod = await inlineTool.load();
    mod.renderTool(stage);
  }
}

function extractYoutubeId(video) {
  if (video.youtubeId) return video.youtubeId;
  if (!video.youtubeUrl) return '';
  try {
    const url = new URL(video.youtubeUrl);
    if (url.hostname.includes('youtu.be')) {
      return url.pathname.replace('/', '');
    }
    return url.searchParams.get('v') || '';
  } catch {
    return '';
  }
}

function renderVideosView(container) {
  const categories = getCategories();
  const videos = getVideos(appState.videoCategory);

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2>🎬 Vídeos</h2>
        <p class="section-subtitle">Conteúdos organizados por trilha de conhecimento e ordem de estudo.</p>
      </div>
    </div>

    <div class="filter-bar">
      <button class="filter-chip ${appState.videoCategory === 'all' ? 'active' : ''}" data-cat="all" type="button">Todas as Trilhas</button>
      ${categories
        .map(
          (c) => `
        <button class="filter-chip ${appState.videoCategory === c.id ? 'active' : ''}" data-cat="${escapeHtml(c.id)}" type="button">
          ${escapeHtml(c.name)}
        </button>`
        )
        .join('')}
    </div>

    <div class="cards-grid">
      ${videos
        .map((v) => {
          const cat = getCategoryById(v.categoryId);
          const locked = v.isPro && !appState.isPro;
          const ytId = extractYoutubeId(v);
          return `
            <article class="card">
              <div class="card-meta" style="justify-content:space-between;">
                <span class="badge badge-cyan">${escapeHtml(cat?.name || v.categoryId)}</span>
                <span class="badge ${v.isPro ? 'badge-amber' : 'badge-green'}">
                  #${v.order ?? '-'} • ${v.isPro ? '🔒 PRO' : 'GRATUITO'}
                </span>
              </div>

              ${
                locked
                  ? renderProLockCard(v.title, 'Conteúdo exclusivo para membros PRO.')
                  : `
                <div class="video-frame-wrap">
                  <iframe
                    src="https://www.youtube-nocookie.com/embed/${escapeHtml(ytId)}"
                    title="${escapeHtml(v.title)}"
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen
                  ></iframe>
                </div>
                <h3 class="card-title">${escapeHtml(v.title)}</h3>
              `
              }
            </article>
          `;
        })
        .join('')}
    </div>
  `;

  container.querySelectorAll('.filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.videoCategory = btn.dataset.cat;
      renderVideosView(container);
    });
  });

  bindGoProButtons(container);
}

function renderRoute(route, subRoute = null) {
  if (!appState.user) return;
  appContentEl.innerHTML = '';

  switch (route) {
    case 'ferramentas':
      renderToolsView(appContentEl, subRoute);
      break;
    case 'videos':
      renderVideosView(appContentEl);
      break;
    case 'questoes':
      renderQuizView(appContentEl, appState);
      break;
    case 'ranking':
      renderRankingView(appContentEl, appState);
      break;
    case 'loja':
      renderStoreView(appContentEl, appState);
      break;
    case 'home':
    default:
      renderHomeView(appContentEl);
      break;
  }
}

async function enterAuthenticatedApp(session) {
  appState.user = session.user;
  authGateEl.classList.add('hidden');
  appShellEl.classList.remove('hidden');

  sidebarUserBox.innerHTML = renderSkeleton('profile', 1);
  appState.profile = await fetchOrSyncProfile(session.user);
  appState.isPro = Boolean(appState.profile?.is_pro);

  renderUserBox();
  updateWhatsAppLinks();
  initRouter(renderRoute);
}

function showAuthGate() {
  appState.user = null;
  appState.profile = null;
  appState.isPro = false;
  appShellEl.classList.add('hidden');
  authGateEl.classList.remove('hidden');

  if (!isSupabaseConfigured()) {
    configBannerEl?.classList.remove('hidden');
  } else {
    configBannerEl?.classList.add('hidden');
  }
}

async function bootstrap() {
  initModalHandlers();
  initDrawerControls();
  updateWhatsAppLinks();

  googleLoginBtn?.addEventListener('click', () => {
    withButtonLock(googleLoginBtn, signInWithGoogle, 'Conectando ao Google...');
  });

  logoutBtn?.addEventListener('click', () => {
    withButtonLock(logoutBtn, async () => {
      await signOut();
      showAuthGate();
    }, 'Saindo...');
  });

  if (!isSupabaseConfigured()) {
    showAuthGate();
    return;
  }

  try {
    const session = await getSession();
    if (session?.user) {
      await enterAuthenticatedApp(session);
    } else {
      showAuthGate();
    }

    onAuthChange(async (event, sessionChanged) => {
      if (event === 'SIGNED_IN' && sessionChanged?.user) {
        await enterAuthenticatedApp(sessionChanged);
      } else if (event === 'SIGNED_OUT') {
        showAuthGate();
      }
    });
  } catch (err) {
    console.error('Erro na inicialização:', err);
    showToast('Erro ao inicializar autenticação. Verifique src/config.js.', 'error');
    showAuthGate();
  }
}

bootstrap();

import { getCategories } from '../../core/registry.js';
import { getSupabase } from '../../core/auth.js';
import { escapeHtml, renderSkeleton, showToast, withButtonLock } from '../../core/ui-feedback.js';
import { getCurrentIsoWeek } from '../quiz/quiz.js';

export function renderRankingView(container, appState) {
  const categories = getCategories();
  let selectedCategory = 'all';
  const isoWeek = getCurrentIsoWeek();

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2>🏆 Ranking Semanal</h2>
        <p class="section-subtitle">
          Classificação da semana ISO <span class="mono text-amber">${isoWeek}</span> • Pontuação justa (1º acerto por questão).
        </p>
      </div>
      <button id="refresh-ranking-btn" class="btn btn-secondary btn-sm" type="button">Atualizar</button>
    </div>

    <div class="filter-bar" id="ranking-filters">
      <button class="filter-chip active" data-cat="all" type="button">Geral</button>
      ${categories
        .map(
          (c) => `
        <button class="filter-chip" data-cat="${escapeHtml(c.id)}" type="button">
          ${escapeHtml(c.name)}
        </button>`
        )
        .join('')}
    </div>

    <div id="ranking-body">
      ${renderSkeleton('table', 5)}
    </div>
  `;

  const bodyEl = container.querySelector('#ranking-body');
  const refreshBtn = container.querySelector('#refresh-ranking-btn');

  async function loadRanking() {
    bodyEl.innerHTML = renderSkeleton('table', 5);
    const sb = getSupabase();

    if (!sb) {
      bodyEl.innerHTML = `
        <div class="alert-banner alert-warning">
          Conecte o Supabase em <code>src/config.js</code> para visualizar o Ranking Semanal ao vivo.
        </div>
      `;
      return;
    }

    let query = sb
      .from('weekly_ranking')
      .select('user_id, full_name, avatar_url, is_pro, category_id, total_points, correct_count, iso_week')
      .eq('iso_week', isoWeek);

    if (selectedCategory !== 'all') {
      query = query.eq('category_id', selectedCategory);
    }

    const { data, error } = await query;

    if (error) {
      bodyEl.innerHTML = `
        <div class="alert-banner alert-warning">
          Erro ao carregar ranking: ${escapeHtml(error.message)}
        </div>
      `;
      return;
    }

    // Agrega por usuário quando filtro = 'all' (pois a view agrupa por user_id + category_id)
    const map = new Map();
    for (const row of data || []) {
      const prev = map.get(row.user_id) || {
        user_id: row.user_id,
        full_name: row.full_name || 'Técnico',
        avatar_url: row.avatar_url || '',
        is_pro: Boolean(row.is_pro),
        total_points: 0,
        correct_count: 0,
      };
      prev.total_points += Number(row.total_points || 0);
      prev.correct_count += Number(row.correct_count || 0);
      map.set(row.user_id, prev);
    }

    const rows = Array.from(map.values()).sort((a, b) => b.total_points - a.total_points);

    if (rows.length === 0) {
      bodyEl.innerHTML = `
        <div class="card">
          <p class="text-muted" style="margin:0;">
            Ainda não há pontuações registradas nesta semana (${isoWeek}). Responda questões no Simulado para liderar o ranking!
          </p>
        </div>
      `;
      return;
    }

    bodyEl.innerHTML = `
      <div class="table-wrap">
        <table class="ranking-table">
          <thead>
            <tr>
              <th>Pos</th>
              <th>Participante</th>
              <th>Acertos</th>
              <th>Pontos</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map((row, idx) => {
                const isMe = appState.user?.id === row.user_id;
                const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                return `
                  <tr class="${isMe ? 'is-me' : ''}">
                    <td class="mono"><strong>${medal}</strong></td>
                    <td>
                      <div style="display:flex; align-items:center; gap:10px;">
                        <img
                          src="${escapeHtml(row.avatar_url || '/assets/favicon.svg')}"
                          alt=""
                          class="user-avatar"
                          style="width:32px; height:32px;"
                        />
                        <div>
                          <strong>${escapeHtml(row.full_name)}</strong>
                          ${isMe ? '<span class="badge badge-cyan" style="margin-left:6px;">Você</span>' : ''}
                          ${row.is_pro ? '<span class="badge badge-amber" style="margin-left:6px;">PRO</span>' : ''}
                        </div>
                      </div>
                    </td>
                    <td class="mono">${row.correct_count}</td>
                    <td class="mono text-amber"><strong>${row.total_points} pts</strong></td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  container.querySelectorAll('#ranking-filters .filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('#ranking-filters .filter-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedCategory = btn.dataset.cat;
      withButtonLock(btn, loadRanking, 'Filtrando...');
    });
  });

  refreshBtn?.addEventListener('click', () => {
    withButtonLock(refreshBtn, async () => {
      await loadRanking();
      showToast('Ranking atualizado.', 'success', 2000);
    }, 'Atualizando...');
  });

  loadRanking();
}

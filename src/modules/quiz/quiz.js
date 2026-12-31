import { getCategories, getCategoryById, getQuestions } from '../../core/registry.js';
import { getSupabase } from '../../core/auth.js';
import { escapeHtml, showToast, withButtonLock } from '../../core/ui-feedback.js';

/**
 * Retorna a semana ISO atual no formato YYYY-Www (ex: 2026-W53),
 * compatível com to_char(..., 'IYYY-"W"IW') no PostgreSQL.
 */
export function getCurrentIsoWeek(date = new Date()) {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp - yearStart) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function renderQuizView(container, appState) {
  const categories = getCategories();
  let selectedCategory = 'all';
  let currentIndex = 0;
  let selectedOption = null;
  let answered = false;

  const isoWeek = getCurrentIsoWeek();

  function render() {
    const questions = getQuestions(selectedCategory);
    if (currentIndex >= questions.length) currentIndex = 0;
    const q = questions[currentIndex];
    const cat = q ? getCategoryById(q.categoryId) : null;

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>📝 Simulado Técnico</h2>
          <p class="section-subtitle">
            Semana ISO atual: <span class="mono text-amber">${isoWeek}</span> •
            Apenas o <strong>1º acerto</strong> por questão na semana pontua no Ranking (anti-farm).
          </p>
        </div>
        <div class="badge badge-cyan">${questions.length} questões</div>
      </div>

      <div class="filter-bar" role="tablist" aria-label="Filtrar questões por categoria">
        <button class="filter-chip ${selectedCategory === 'all' ? 'active' : ''}" data-cat="all" type="button">Todas</button>
        ${categories
          .map(
            (c) => `
          <button class="filter-chip ${selectedCategory === c.id ? 'active' : ''}" data-cat="${escapeHtml(c.id)}" type="button">
            ${escapeHtml(c.name)}
          </button>`
          )
          .join('')}
      </div>

      ${
        !q
          ? `<div class="card"><p>Nenhuma questão encontrada para esta categoria.</p></div>`
          : `
        <div class="quiz-card">
          <div class="card-meta" style="justify-content:space-between; margin-bottom:12px;">
            <div class="card-meta">
              <span class="badge badge-amber">${escapeHtml(cat?.name || q.categoryId)}</span>
              <span class="badge badge-muted">${escapeHtml(q.difficulty)}</span>
              <span class="badge badge-green">+${q.points} pts</span>
            </div>
            <span class="mono text-muted">Questão ${currentIndex + 1} de ${questions.length}</span>
          </div>

          <h3 style="margin:0 0 8px; line-height:1.45;">${escapeHtml(q.enunciado)}</h3>

          <div class="quiz-options" id="quiz-options">
            ${q.alternativas
              .map((alt, idx) => {
                let stateClass = '';
                if (answered) {
                  if (idx === q.gabarito) stateClass = 'correct';
                  else if (idx === selectedOption) stateClass = 'wrong';
                } else if (idx === selectedOption) {
                  stateClass = 'selected';
                }
                const letter = String.fromCharCode(65 + idx);
                return `
                  <button
                    type="button"
                    class="quiz-option ${stateClass}"
                    data-idx="${idx}"
                    ${answered ? 'disabled' : ''}
                  >
                    <strong class="mono">${letter})</strong>
                    <span>${escapeHtml(alt)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>

          ${
            answered
              ? `
            <div class="alert-banner ${selectedOption === q.gabarito ? 'alert-info' : 'alert-warning'}" style="margin-top:14px;">
              <strong>${selectedOption === q.gabarito ? '✔ Resposta correta!' : '✖ Resposta incorreta.'}</strong>
              <p style="margin:6px 0 0;">${escapeHtml(q.explicacao)}</p>
            </div>
          `
              : ''
          }

          <div style="display:flex; flex-wrap:wrap; gap:10px; justify-content:space-between; margin-top:16px;">
            <div style="display:flex; gap:10px;">
              <button id="quiz-prev-btn" class="btn btn-ghost" type="button" ${currentIndex === 0 ? 'disabled' : ''}>
                ← Anterior
              </button>
              <button id="quiz-next-btn" class="btn btn-secondary" type="button" ${currentIndex >= questions.length - 1 ? 'disabled' : ''}>
                Próxima →
              </button>
            </div>
            <button
              id="quiz-submit-btn"
              class="btn btn-primary"
              type="button"
              ${answered ? 'disabled' : ''}
            >
              Confirmar Resposta
            </button>
          </div>
        </div>
      `
      }
    `;

    // Filtros
    container.querySelectorAll('.filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCategory = btn.dataset.cat;
        currentIndex = 0;
        selectedOption = null;
        answered = false;
        render();
      });
    });

    // Seleção de alternativa
    container.querySelectorAll('.quiz-option').forEach((optBtn) => {
      optBtn.addEventListener('click', () => {
        if (answered) return;
        selectedOption = Number(optBtn.dataset.idx);
        container.querySelectorAll('.quiz-option').forEach((b) => b.classList.remove('selected'));
        optBtn.classList.add('selected');
      });
    });

    // Navegação anterior/próxima
    container.querySelector('#quiz-prev-btn')?.addEventListener('click', () => {
      if (currentIndex > 0) {
        currentIndex -= 1;
        selectedOption = null;
        answered = false;
        render();
      }
    });

    container.querySelector('#quiz-next-btn')?.addEventListener('click', () => {
      if (currentIndex < questions.length - 1) {
        currentIndex += 1;
        selectedOption = null;
        answered = false;
        render();
      }
    });

    // Envio com trava anti-clique duplo
    const submitBtn = container.querySelector('#quiz-submit-btn');
    submitBtn?.addEventListener('click', () => {
      if (selectedOption === null) {
        showToast('Selecione uma alternativa antes de confirmar.', 'warning');
        return;
      }

      withButtonLock(
        submitBtn,
        async () => {
          const isCorrect = selectedOption === q.gabarito;
          let awardedPoints = 0;
          let alreadyScoredThisWeek = false;

          const sb = getSupabase();
          if (sb && appState.user) {
            if (isCorrect) {
              // Anti-farm: verifica se já pontuou nesta questão nesta semana ISO
              const { data: existingScore, error: checkErr } = await sb
                .from('quiz_attempts')
                .select('id')
                .eq('user_id', appState.user.id)
                .eq('question_id', q.id)
                .eq('iso_week', isoWeek)
                .gt('points_awarded', 0)
                .maybeSingle();

              if (checkErr) {
                console.warn('Erro ao verificar tentativa anterior:', checkErr.message);
              }

              if (existingScore) {
                alreadyScoredThisWeek = true;
                awardedPoints = 0;
              } else {
                awardedPoints = q.points;
              }
            }

            const { error: insertErr } = await sb.from('quiz_attempts').insert({
              user_id: appState.user.id,
              question_id: q.id,
              category_id: q.categoryId,
              is_correct: isCorrect,
              points_awarded: awardedPoints,
              iso_week: isoWeek,
            });

            if (insertErr) {
              // Caso bata no índice único anti-farm em concorrência, trata graciosamente
              if (insertErr.code === '23505') {
                alreadyScoredThisWeek = true;
                awardedPoints = 0;
              } else {
                showToast(`Não foi possível salvar no Supabase: ${insertErr.message}`, 'error');
              }
            }
          }

          answered = true;
          render();

          if (isCorrect) {
            if (alreadyScoredThisWeek) {
              showToast(
                'Acertou! Você já pontuou nesta questão nesta semana ISO (anti-farm ativo).',
                'info',
                4800
              );
            } else {
              showToast(`Parabéns! +${awardedPoints || q.points} pontos no Ranking Semanal!`, 'success');
            }
          } else {
            showToast('Resposta incorreta. Confira a explicação abaixo.', 'warning');
          }
        },
        'Registrando...'
      );
    });
  }

  render();
}

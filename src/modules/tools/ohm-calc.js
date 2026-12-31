import { showToast } from '../../core/ui-feedback.js';

/**
 * Ferramenta funcional #1: Calculadora de Lei de Ohm e Potência (V, I, R, P)
 * Modelo plug-and-play: exporta renderTool(container).
 */

const UNIT_FACTORS = {
  V: { V: 1, mV: 1e-3, kV: 1e3 },
  I: { A: 1, mA: 1e-3, kA: 1e3 },
  R: { 'Ω': 1, 'kΩ': 1e3, 'MΩ': 1e6 },
  P: { W: 1, kW: 1e3, mW: 1e-3 },
};

function formatEng(value, unit) {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs === 0) return `0 ${unit}`;
  if (abs >= 1e6) return `${(value / 1e6).toFixed(3)} M${unit}`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(3)} k${unit}`;
  if (abs < 1e-2) return `${(value * 1e3).toFixed(3)} m${unit}`;
  return `${value.toFixed(3)} ${unit}`;
}

function solveOhm({ V, I, R, P }) {
  const known = [
    V !== null ? 'V' : null,
    I !== null ? 'I' : null,
    R !== null ? 'R' : null,
    P !== null ? 'P' : null,
  ].filter(Boolean);

  if (known.length !== 2) {
    throw new Error('Preencha exatamente 2 grandezas para calcular as outras 2.');
  }

  let v = V;
  let i = I;
  let r = R;
  let p = P;

  if (v !== null && i !== null) {
    if (i === 0) throw new Error('A corrente (I) não pode ser zero para calcular R.');
    r = v / i;
    p = v * i;
  } else if (v !== null && r !== null) {
    if (r <= 0) throw new Error('A resistência (R) deve ser maior que zero.');
    i = v / r;
    p = (v * v) / r;
  } else if (v !== null && p !== null) {
    if (v === 0) throw new Error('A tensão (V) não pode ser zero.');
    i = p / v;
    if (i === 0) throw new Error('A potência não pode ser zero ao calcular R.');
    r = (v * v) / p;
  } else if (i !== null && r !== null) {
    if (r < 0) throw new Error('A resistência (R) não pode ser negativa.');
    v = i * r;
    p = i * i * r;
  } else if (i !== null && p !== null) {
    if (i === 0) throw new Error('A corrente (I) não pode ser zero.');
    v = p / i;
    r = p / (i * i);
  } else if (r !== null && p !== null) {
    if (r <= 0 || p < 0) throw new Error('Resistência deve ser > 0 e Potência >= 0.');
    v = Math.sqrt(p * r);
    i = Math.sqrt(p / r);
  }

  return { V: v, I: i, R: r, P: p };
}

export function renderTool(container) {
  container.innerHTML = `
    <div class="card">
      <div class="section-header">
        <div>
          <h3>⚡ Calculadora de Lei de Ohm e Potência</h3>
          <p class="section-subtitle">Preencha <strong>exatamente 2 campos</strong> abaixo e clique em Calcular.</p>
        </div>
        <button id="ohm-clear-btn" class="btn btn-ghost btn-sm" type="button">Limpar</button>
      </div>

      <form id="ohm-form" novalidate>
        <div class="form-grid">
          <div class="field">
            <label for="ohm-v">Tensão (V)</label>
            <div style="display:flex; gap:8px;">
              <input id="ohm-v" class="input" type="number" step="any" placeholder="Ex: 220" />
              <select id="ohm-v-unit" class="select" style="max-width:84px;">
                <option value="V" selected>V</option>
                <option value="mV">mV</option>
                <option value="kV">kV</option>
              </select>
            </div>
          </div>

          <div class="field">
            <label for="ohm-i">Corrente (I)</label>
            <div style="display:flex; gap:8px;">
              <input id="ohm-i" class="input" type="number" step="any" placeholder="Ex: 25" />
              <select id="ohm-i-unit" class="select" style="max-width:84px;">
                <option value="A" selected>A</option>
                <option value="mA">mA</option>
                <option value="kA">kA</option>
              </select>
            </div>
          </div>

          <div class="field">
            <label for="ohm-r">Resistência (R)</label>
            <div style="display:flex; gap:8px;">
              <input id="ohm-r" class="input" type="number" step="any" placeholder="Ex: 8.8" />
              <select id="ohm-r-unit" class="select" style="max-width:84px;">
                <option value="Ω" selected>Ω</option>
                <option value="kΩ">kΩ</option>
                <option value="MΩ">MΩ</option>
              </select>
            </div>
          </div>

          <div class="field">
            <label for="ohm-p">Potência (P)</label>
            <div style="display:flex; gap:8px;">
              <input id="ohm-p" class="input" type="number" step="any" placeholder="Ex: 5500" />
              <select id="ohm-p-unit" class="select" style="max-width:84px;">
                <option value="W" selected>W</option>
                <option value="kW">kW</option>
                <option value="mW">mW</option>
              </select>
            </div>
          </div>
        </div>

        <div style="margin-top:16px; display:flex; flex-wrap:wrap; gap:10px;">
          <button type="submit" class="btn btn-primary">Calcular Grandezas</button>
          <button type="button" id="ohm-example-btn" class="btn btn-secondary">Exemplo Chuveiro 220V / 5500W</button>
        </div>
      </form>

      <div id="ohm-results" class="calc-results-grid hidden" aria-live="polite"></div>
    </div>
  `;

  const form = container.querySelector('#ohm-form');
  const resultsEl = container.querySelector('#ohm-results');
  const clearBtn = container.querySelector('#ohm-clear-btn');
  const exampleBtn = container.querySelector('#ohm-example-btn');

  const getVal = (id, unitId, map) => {
    const raw = container.querySelector(`#${id}`).value.trim();
    if (raw === '') return null;
    const num = Number(raw);
    if (!Number.isFinite(num)) throw new Error('Insira apenas números válidos.');
    const factor = map[container.querySelector(`#${unitId}`).value] || 1;
    return num * factor;
  };

  const renderResults = (res) => {
    resultsEl.classList.remove('hidden');
    resultsEl.innerHTML = `
      <div class="metric-box">
        <span>Tensão (V)</span>
        <strong>${formatEng(res.V, 'V')}</strong>
      </div>
      <div class="metric-box">
        <span>Corrente (I)</span>
        <strong>${formatEng(res.I, 'A')}</strong>
      </div>
      <div class="metric-box">
        <span>Resistência (R)</span>
        <strong>${formatEng(res.R, 'Ω')}</strong>
      </div>
      <div class="metric-box">
        <span>Potência (P)</span>
        <strong>${formatEng(res.P, 'W')}</strong>
      </div>
    `;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    try {
      const inputs = {
        V: getVal('ohm-v', 'ohm-v-unit', UNIT_FACTORS.V),
        I: getVal('ohm-i', 'ohm-i-unit', UNIT_FACTORS.I),
        R: getVal('ohm-r', 'ohm-r-unit', UNIT_FACTORS.R),
        P: getVal('ohm-p', 'ohm-p-unit', UNIT_FACTORS.P),
      };
      const res = solveOhm(inputs);
      renderResults(res);
      showToast('Cálculo concluído!', 'success', 2200);
    } catch (err) {
      showToast(err.message, 'warning');
    }
  });

  clearBtn.addEventListener('click', () => {
    ['ohm-v', 'ohm-i', 'ohm-r', 'ohm-p'].forEach((id) => {
      container.querySelector(`#${id}`).value = '';
    });
    resultsEl.classList.add('hidden');
    resultsEl.innerHTML = '';
  });

  exampleBtn.addEventListener('click', () => {
    container.querySelector('#ohm-v').value = '220';
    container.querySelector('#ohm-v-unit').value = 'V';
    container.querySelector('#ohm-i').value = '';
    container.querySelector('#ohm-r').value = '';
    container.querySelector('#ohm-p').value = '5500';
    container.querySelector('#ohm-p-unit').value = 'W';
    form.requestSubmit();
  });
}

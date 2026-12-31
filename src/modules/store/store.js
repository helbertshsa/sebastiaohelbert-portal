import { CONFIG, isApiServerConfigured } from '../../config.js';
import { getCategories, getStoreItemById, getStoreItems } from '../../core/registry.js';
import { escapeHtml, openModal, showToast, withButtonLock } from '../../core/ui-feedback.js';

const TYPE_LABELS = {
  all: 'Todos',
  pro_plan: 'Plano PRO',
  digital: 'Materiais Digitais',
  affiliate: 'Recomendados',
};

export function renderStoreView(container, appState) {
  const categories = getCategories();
  let selectedType = 'all';
  let selectedCategory = 'all';

  function render() {
    const items = getStoreItems({ categoryId: selectedCategory, type: selectedType });

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>🛒 Loja Técnica &amp; Plano PRO</h2>
          <p class="section-subtitle">
            Pagamento seguro via <strong>Mercado Pago</strong>: Pix (aprovação imediata) ou Cartão de Crédito/Débito.
          </p>
        </div>
        ${
          appState.isPro
            ? '<span class="badge badge-green">✔ Você já é Membro PRO</span>'
            : '<span class="badge badge-amber">⚡ Liberação automática via Webhook</span>'
        }
      </div>

      <div class="filter-bar" aria-label="Filtrar por tipo de produto">
        ${Object.entries(TYPE_LABELS)
          .map(
            ([key, label]) => `
          <button class="filter-chip ${selectedType === key ? 'active' : ''}" data-type="${key}" type="button">
            ${escapeHtml(label)}
          </button>`
          )
          .join('')}
      </div>

      <div class="filter-bar" aria-label="Filtrar por categoria">
        <button class="filter-chip ${selectedCategory === 'all' ? 'active' : ''}" data-cat="all" type="button">Todas categorias</button>
        ${categories
          .map(
            (c) => `
          <button class="filter-chip ${selectedCategory === c.id ? 'active' : ''}" data-cat="${escapeHtml(c.id)}" type="button">
            ${escapeHtml(c.shortName)}
          </button>`
          )
          .join('')}
      </div>

      <div class="cards-grid">
        ${items
          .map(
            (item) => `
          <article class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <span class="badge ${item.type === 'pro_plan' ? 'badge-amber' : item.type === 'digital' ? 'badge-cyan' : 'badge-muted'}">
                ${escapeHtml(item.badge || TYPE_LABELS[item.type])}
              </span>
              <span class="price-tag">${escapeHtml(item.priceFormatted)}</span>
            </div>

            <img src="${escapeHtml(item.image || '/assets/placeholder-product.svg')}" alt="${escapeHtml(item.title)}" style="border-radius:8px; width:100%; height:140px; object-fit:cover;" />

            <h3 class="card-title">${escapeHtml(item.title)}</h3>
            <p class="card-desc">${escapeHtml(item.description)}</p>

            <ul style="margin:0; padding-left:18px; color:var(--text-secondary); font-size:0.84rem;">
              ${(item.features || []).map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
            </ul>

            <button
              class="btn ${item.type === 'affiliate' ? 'btn-secondary' : 'btn-primary'} btn-block store-buy-btn"
              data-id="${escapeHtml(item.id)}"
              type="button"
            >
              ${item.type === 'affiliate' ? 'Ver Oferta Recomendada ↗' : 'Comprar com Pix ou Cartão'}
            </button>
          </article>
        `
          )
          .join('')}
      </div>
    `;

    container.querySelectorAll('[data-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedType = btn.dataset.type;
        render();
      });
    });

    container.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCategory = btn.dataset.cat;
        render();
      });
    });

    container.querySelectorAll('.store-buy-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = getStoreItemById(btn.dataset.id);
        if (!item) return;

        if (item.type === 'affiliate') {
          withButtonLock(
            btn,
            async () => {
              window.open(item.mpCheckoutUrl, '_blank', 'noopener,noreferrer');
              showToast('Abrindo link recomendado em nova aba.', 'info', 2500);
            },
            'Abrindo...'
          );
          return;
        }

        openCheckoutModal(item, appState);
      });
    });
  }

  render();
}

function openCheckoutModal(item, appState) {
  const apiReady = isApiServerConfigured();

  openModal({
    title: `Checkout Mercado Pago — ${item.title}`,
    bodyHtml: `
      <div style="display:grid; gap:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; padding:12px; background:var(--bg-primary); border-radius:10px; border:1px solid var(--border-color);">
          <div>
            <strong>${escapeHtml(item.title)}</strong>
            <div class="text-muted" style="font-size:0.84rem;">Conta: ${escapeHtml(appState.user?.email || 'Autenticado')}</div>
          </div>
          <span class="price-tag">${escapeHtml(item.priceFormatted)}</span>
        </div>

        <div class="alert-banner alert-info" style="margin:0;">
          <strong>Escolha sua forma de pagamento:</strong>
          <ul style="margin:6px 0 0; padding-left:18px;">
            <li><strong>Pix (Aprovação Imediata):</strong> Gere o QR Code e pague no app do seu banco.</li>
            <li><strong>Cartão de Crédito/Débito:</strong> Parcelamento e pagamento seguro via Checkout Pro do Mercado Pago.</li>
          </ul>
        </div>

        <div style="display:grid; gap:10px;">
          <button id="mp-pix-btn" class="btn btn-primary btn-block" type="button">
            ⚡ Gerar QR Code Pix (Aprovação Imediata)
          </button>

          <button id="mp-checkout-pro-btn" class="btn btn-secondary btn-block" type="button">
            💳 Pagar com Cartão ou Pix no Mercado Pago ↗
          </button>
        </div>

        <div id="mp-pix-result"></div>

        ${
          !apiReady
            ? `<p class="text-muted" style="font-size:0.8rem; margin:0;">
                Nota técnica: O botão de QR Code transparente usa o backend <code>/server</code> (Render).
                Enquanto <code>API_SERVER_URL</code> estiver como placeholder em <code>src/config.js</code>, utilize o Checkout Pro acima.
              </p>`
            : ''
        }
      </div>
    `,
    onMount: (modalBody) => {
      const pixBtn = modalBody.querySelector('#mp-pix-btn');
      const checkoutProBtn = modalBody.querySelector('#mp-checkout-pro-btn');
      const pixResult = modalBody.querySelector('#mp-pix-result');

      checkoutProBtn?.addEventListener('click', () => {
        withButtonLock(
          checkoutProBtn,
          async () => {
            const targetUrl = item.mpCheckoutUrl || CONFIG.CHECKOUT_BASE_URL;
            window.open(targetUrl, '_blank', 'noopener,noreferrer');
            showToast('Checkout Pro do Mercado Pago aberto em nova aba.', 'info');
          },
          'Redirecionando...'
        );
      });

      pixBtn?.addEventListener('click', () => {
        withButtonLock(
          pixBtn,
          async () => {
            if (!isApiServerConfigured()) {
              showToast(
                'Configure API_SERVER_URL em src/config.js (deploy do /server no Render) para gerar Pix transparente.',
                'warning',
                5000
              );
              return;
            }

            const resp = await fetch(`${CONFIG.API_SERVER_URL}/api/mp/create-payment`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                paymentMethod: 'pix',
                productId: item.id,
                productTitle: item.title,
                productType: item.type,
                amount: item.price,
                userId: appState.user?.id,
                userEmail: appState.user?.email,
              }),
            });

            const data = await resp.json();
            if (!resp.ok) {
              throw new Error(data.error || 'Falha ao gerar cobrança Pix.');
            }

            pixResult.innerHTML = `
              <div class="qr-box">
                <strong>Escaneie o QR Code no app do seu banco</strong>
                ${
                  data.qr_code_base64
                    ? `<img src="data:image/png;base64,${escapeHtml(data.qr_code_base64)}" alt="QR Code Pix" />`
                    : ''
                }
                <textarea id="pix-copy-paste" class="input mono" rows="3" readonly style="font-size:0.78rem;">${escapeHtml(data.qr_code || '')}</textarea>
                <button id="copy-pix-code-btn" class="btn btn-primary btn-sm btn-block" type="button">
                  Copiar Código Pix (Copia e Cola)
                </button>
              </div>
            `;

            pixResult.querySelector('#copy-pix-code-btn')?.addEventListener('click', async () => {
              await navigator.clipboard.writeText(data.qr_code || '');
              showToast('Código Pix copiado!', 'success');
            });

            showToast('QR Code Pix gerado! Após pagar, seu acesso é liberado automaticamente.', 'success');
          },
          'Gerando Pix...'
        ).catch((err) => {
          showToast(err.message || 'Erro ao comunicar com servidor de pagamento.', 'error');
        });
      });
    },
  });
}

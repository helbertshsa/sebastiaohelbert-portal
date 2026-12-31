import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { MercadoPagoConfig, Payment, Preference } from 'mercadopago';
import { createClient } from '@supabase/supabase-js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN ? process.env.FRONTEND_ORIGIN.split(',') : '*',
  })
);
app.use(express.json());

// Clientes configurados via variáveis de ambiente (Render)
const mpAccessToken = process.env.MP_ACCESS_TOKEN || '';
const mpClient = mpAccessToken ? new MercadoPagoConfig({ accessToken: mpAccessToken }) : null;

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabaseAdmin =
  supabaseUrl && supabaseServiceKey ? createClient(supabaseUrl, supabaseServiceKey) : null;

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'sebastiaohelbert-mp-server',
    mpConfigured: Boolean(mpClient),
    supabaseConfigured: Boolean(supabaseAdmin),
  });
});

/**
 * Cria pagamento Pix (QR Code + Copia e Cola) ou Preferência Checkout Pro (Cartão).
 * POST /api/mp/create-payment
 */
app.post('/api/mp/create-payment', async (req, res) => {
  try {
    if (!mpClient) {
      return res.status(503).json({
        error: 'MP_ACCESS_TOKEN não configurado no servidor.',
      });
    }

    const { paymentMethod = 'pix', productId, productTitle, productType, amount, userId, userEmail } =
      req.body || {};

    if (!productId || !amount || !userId) {
      return res.status(400).json({
        error: 'Campos obrigatórios: productId, amount e userId.',
      });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ error: 'Valor inválido.' });
    }

    const notificationUrl = process.env.PUBLIC_SERVER_URL
      ? `${process.env.PUBLIC_SERVER_URL.replace(/\/$/, '')}/api/mp/webhook`
      : undefined;

    if (paymentMethod === 'pix') {
      const paymentApi = new Payment(mpClient);
      const mpResp = await paymentApi.create({
        body: {
          transaction_amount: numericAmount,
          description: productTitle || productId,
          payment_method_id: 'pix',
          payer: {
            email: userEmail || 'cliente@sebastiaohelbert.com.br',
          },
          external_reference: JSON.stringify({ userId, productId, productType }),
          notification_url: notificationUrl,
        },
      });

      const txData = mpResp.point_of_interaction?.transaction_data || {};

      if (supabaseAdmin) {
        await supabaseAdmin.from('orders').upsert(
          {
            user_id: userId,
            product_id: productId,
            product_type: productType || 'digital',
            amount: numericAmount,
            status: mpResp.status || 'pending',
            mp_payment_id: String(mpResp.id),
            payment_method: 'pix',
          },
          { onConflict: 'mp_payment_id' }
        );
      }

      return res.json({
        paymentId: mpResp.id,
        status: mpResp.status,
        qr_code: txData.qr_code || '',
        qr_code_base64: txData.qr_code_base64 || '',
        ticket_url: txData.ticket_url || '',
      });
    }

    // Modo Cartão / Checkout Pro via Preference API
    const preferenceApi = new Preference(mpClient);
    const prefResp = await preferenceApi.create({
      body: {
        items: [
          {
            id: productId,
            title: productTitle || productId,
            quantity: 1,
            unit_price: numericAmount,
            currency_id: 'BRL',
          },
        ],
        payer: {
          email: userEmail || undefined,
        },
        external_reference: JSON.stringify({ userId, productId, productType }),
        notification_url: notificationUrl,
      },
    });

    return res.json({
      preferenceId: prefResp.id,
      init_point: prefResp.init_point,
      sandbox_init_point: prefResp.sandbox_init_point,
    });
  } catch (err) {
    console.error('Erro em /api/mp/create-payment:', err);
    return res.status(500).json({
      error: err.message || 'Erro interno ao criar pagamento no Mercado Pago.',
    });
  }
});

/**
 * Webhook do Mercado Pago para confirmar pagamento e liberar `is_pro = true` no Supabase.
 * POST /api/mp/webhook
 */
app.post('/api/mp/webhook', async (req, res) => {
  try {
    const topic = req.query.topic || req.body?.type;
    const paymentId = req.query['data.id'] || req.body?.data?.id;

    if (!paymentId || (topic && topic !== 'payment')) {
      return res.status(200).json({ received: true, ignored: true });
    }

    if (!mpClient || !supabaseAdmin) {
      console.warn('Webhook recebido, mas MP_ACCESS_TOKEN ou SUPABASE_SERVICE_ROLE_KEY ausentes.');
      return res.status(200).json({ received: true, configured: false });
    }

    const paymentApi = new Payment(mpClient);
    const payment = await paymentApi.get({ id: paymentId });

    let meta = {};
    try {
      meta = payment.external_reference ? JSON.parse(payment.external_reference) : {};
    } catch {
      meta = {};
    }

    // Atualiza status do pedido
    await supabaseAdmin
      .from('orders')
      .update({
        status: payment.status,
        updated_at: new Date().toISOString(),
      })
      .eq('mp_payment_id', String(payment.id));

    // Se aprovado e for plano PRO, libera is_pro = true no Supabase
    if (payment.status === 'approved' && meta.userId && meta.productType === 'pro_plan') {
      const { error: proError } = await supabaseAdmin
        .from('profiles')
        .update({
          is_pro: true,
          pro_since: new Date().toISOString(),
        })
        .eq('id', meta.userId);

      if (proError) {
        console.error('Erro ao ativar PRO no Supabase:', proError);
      } else {
        console.log(`PRO ativado para usuário ${meta.userId} (pagamento ${payment.id})`);
      }
    }

    return res.status(200).json({ received: true, status: payment.status });
  } catch (err) {
    console.error('Erro em /api/mp/webhook:', err);
    return res.status(500).json({ error: 'Erro ao processar webhook' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor Mercado Pago rodando na porta ${PORT}`);
});

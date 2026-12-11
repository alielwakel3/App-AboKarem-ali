import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  authenticatePaymob,
  generatePaymobPaymentKey,
  inquirePaymobOrderStatus,
  PAYMOB_CONFIG,
  payWithMobileWallet,
  registerPaymobOrder,
} from './server/paymob.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json());

  // Paymob public configuration (no secret API key exposed to browser)
  app.get('/api/paymob/config', (_req, res) => {
    res.json({
      iframeId: PAYMOB_CONFIG.IFRAME_ID,
      integrationIdCard: PAYMOB_CONFIG.INTEGRATION_ID_CARD,
      integrationIdWallet: PAYMOB_CONFIG.INTEGRATION_ID_WALLET,
    });
  });

  // Create Paymob payment session (Card iframe or Mobile Wallet)
  app.post('/api/paymob/create-session', async (req, res) => {
    try {
      const {
        amountEgp,
        method,
        passengerName,
        passengerPhone,
        walletPhone,
        merchantOrderId,
        itemName,
      } = req.body as {
        amountEgp?: number;
        method?: 'card' | 'wallet';
        passengerName?: string;
        passengerPhone?: string;
        walletPhone?: string;
        merchantOrderId?: string;
        itemName?: string;
      };

      const amountNum = Number(amountEgp);
      if (!Number.isFinite(amountNum) || amountNum <= 0) {
        res.status(400).json({ error: 'Invalid payment amount' });
        return;
      }
      if (method !== 'card' && method !== 'wallet') {
        res.status(400).json({ error: 'Invalid Paymob method' });
        return;
      }

      const amountCents = Math.round(amountNum * 100);
      const orderRef =
        merchantOrderId || `AKB-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

      const authToken = await authenticatePaymob();
      const orderId = await registerPaymobOrder({
        authToken,
        amountCents,
        merchantOrderId: orderRef,
        itemName: itemName || 'Abo Kareem Bus Ticket',
      });

      const integrationId =
        method === 'card'
          ? PAYMOB_CONFIG.INTEGRATION_ID_CARD
          : PAYMOB_CONFIG.INTEGRATION_ID_WALLET;

      const paymentToken = await generatePaymobPaymentKey({
        authToken,
        amountCents,
        orderId,
        integrationId,
        passengerName: passengerName || 'Passenger',
        passengerPhone: passengerPhone || '01000000000',
      });

      if (method === 'card') {
        const iframeUrl = `https://accept.paymob.com/api/acceptance/iframes/${PAYMOB_CONFIG.IFRAME_ID}?payment_token=${encodeURIComponent(paymentToken)}`;
        res.json({
          mode: 'iframe',
          orderId,
          merchantOrderId: orderRef,
          amountCents,
          iframeUrl,
        });
        return;
      }

      const walletResult = await payWithMobileWallet({
        paymentToken,
        walletPhone: walletPhone || passengerPhone || '',
      });

      res.json({
        mode: 'wallet',
        orderId,
        merchantOrderId: orderRef,
        amountCents,
        transactionId: walletResult.id,
        pending: Boolean(walletResult.pending),
        success: Boolean(walletResult.success),
        redirectUrl: walletResult.iframe_redirection_url || walletResult.redirect_url || null,
        message: walletResult.data?.message || null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Paymob session error';
      res.status(502).json({ error: msg });
    }
  });

  // Verify live Paymob order payment status
  app.get('/api/paymob/verify-order', async (req, res) => {
    try {
      const orderId = String(req.query.orderId || '').trim();
      if (!orderId) {
        res.status(400).json({ error: 'orderId is required' });
        return;
      }
      const status = await inquirePaymobOrderStatus(orderId);
      res.json(status);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to verify Paymob order';
      res.status(502).json({ error: msg });
    }
  });

  // Callback landing inside iframe after Paymob completes transaction
  app.get('/api/paymob/callback', (req, res) => {
    const success = req.query.success === 'true';
    const pending = req.query.pending === 'true';
    const orderId = String(req.query.order || '');
    const transactionId = String(req.query.id || '');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Paymob Callback</title>
  <style>
    body { font-family: system-ui, sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; background:#fafafa; color:#09090b; }
    .box { text-align:center; padding:24px; border:1px solid #e4e4e7; border-radius:16px; background:#fff; max-width:340px; }
    .ok { color:#047857; font-weight:800; }
    .fail { color:#b91c1c; font-weight:800; }
  </style>
</head>
<body>
  <div class="box">
    <p class="${success ? 'ok' : 'fail'}">
      ${success ? 'تم تأكيد الدفع بنجاح — جاري إصدار التذكرة...' : 'لم يكتمل الدفع أو تم إلغاؤه.'}
    </p>
  </div>
  <script>
    try {
      window.parent.postMessage({
        type: 'PAYMOB_PAYMENT_RESULT',
        success: ${JSON.stringify(success)},
        pending: ${JSON.stringify(pending)},
        orderId: ${JSON.stringify(orderId)},
        transactionId: ${JSON.stringify(transactionId)}
      }, '*');
    } catch (e) {}
  </script>
</body>
</html>`);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

// تكوين بوابة الدفع Paymob - أبو كريم باص (AboKarem Bus)
export const PAYMOB_CONFIG = {
  API_KEY:
    process.env.PAYMOB_API_KEY ||
    'ZXlKaGJHY2lPaUpJVXpVeE1pSXNJblI1Y0NJNklrcFhWQ0o5LmV5SmpiR0Z6Y3lJNklrMWxjbU5vWVc1MElpd2ljSEp2Wm1sc1pWOXdheUk2TVRJMU9UWTFNaXdpYm1GdFpTSTZJbWx1YVhScFlXd2lmUS40NF84UDFtNGRoM091dmpvejRDckVlSjNQc0hucjRiMXN2YzFPZzNTMjhmTWJmVnlyQUx3aEhiWDlYaUc5TENJUTZTcmhXdU5HVktvQXoyZ0xWdS1GQQ==',
  INTEGRATION_ID_CARD: process.env.PAYMOB_INTEGRATION_ID_CARD || '6064119', // بطاقات البنوك
  INTEGRATION_ID_WALLET: process.env.PAYMOB_INTEGRATION_ID_WALLET || '6064267', // المحافظ الإلكترونية
  IFRAME_ID: process.env.PAYMOB_IFRAME_ID || '1099352', // نافذة الدفع للبطاقات
};

const PAYMOB_BASE = 'https://accept.paymob.com/api';

function formatEgyptPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('20')) return `+${digits}`;
  if (digits.startsWith('01')) return `+2${digits}`;
  return `+20${digits}`;
}

export function normalizeLocalWalletPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('20') && digits.length === 12) return `0${digits.slice(2)}`;
  return digits;
}

export async function authenticatePaymob(): Promise<string> {
  const res = await fetch(`${PAYMOB_BASE}/auth/tokens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: PAYMOB_CONFIG.API_KEY }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Paymob auth failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { token?: string };
  if (!data.token) {
    throw new Error('Paymob auth response missing token');
  }
  return data.token;
}

export async function registerPaymobOrder(params: {
  authToken: string;
  amountCents: number;
  merchantOrderId: string;
  itemName: string;
}): Promise<number> {
  const res = await fetch(`${PAYMOB_BASE}/ecommerce/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_token: params.authToken,
      delivery_needed: 'false',
      amount_cents: String(params.amountCents),
      currency: 'EGP',
      merchant_order_id: params.merchantOrderId,
      items: [
        {
          name: params.itemName.slice(0, 50),
          amount_cents: String(params.amountCents),
          description: params.itemName.slice(0, 120),
          quantity: 1,
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Paymob order failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { id?: number };
  if (!data.id) {
    throw new Error('Paymob order response missing order id');
  }
  return data.id;
}

export async function generatePaymobPaymentKey(params: {
  authToken: string;
  amountCents: number;
  orderId: number;
  integrationId: string;
  passengerName: string;
  passengerPhone: string;
}): Promise<string> {
  const nameParts = params.passengerName.trim().split(/\s+/);
  const firstName = nameParts[0] || 'Passenger';
  const lastName = nameParts.slice(1).join(' ') || 'AboKareem';

  const res = await fetch(`${PAYMOB_BASE}/acceptance/payment_keys`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_token: params.authToken,
      amount_cents: String(params.amountCents),
      expiration: 3600,
      order_id: params.orderId,
      billing_data: {
        apartment: 'NA',
        email: 'booking@abokareembus.eg',
        floor: 'NA',
        first_name: firstName,
        street: 'NA',
        building: 'NA',
        phone_number: formatEgyptPhone(params.passengerPhone),
        shipping_method: 'NA',
        postal_code: 'NA',
        city: 'Samanoud',
        country: 'EG',
        last_name: lastName,
        state: 'Gharbia',
      },
      currency: 'EGP',
      integration_id: Number(params.integrationId),
      lock_order_when_paid: 'false',
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Paymob payment_keys failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { token?: string };
  if (!data.token) {
    throw new Error('Paymob payment_keys response missing token');
  }
  return data.token;
}

export async function payWithMobileWallet(params: {
  paymentToken: string;
  walletPhone: string;
}): Promise<{
  id?: number;
  pending?: boolean;
  success?: boolean;
  redirect_url?: string;
  iframe_redirection_url?: string;
  data?: { message?: string };
}> {
  const res = await fetch(`${PAYMOB_BASE}/acceptance/payments/pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source: {
        identifier: normalizeLocalWalletPhone(params.walletPhone),
        subtype: 'WALLET',
      },
      payment_token: params.paymentToken,
    }),
  });

  const data = (await res.json()) as {
    id?: number;
    pending?: boolean;
    success?: boolean;
    redirect_url?: string;
    iframe_redirection_url?: string;
    detail?: string;
    message?: string;
    data?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(
      data.detail || data.message || data.data?.message || `Wallet pay failed (${res.status})`
    );
  }

  return data;
}

export async function inquirePaymobOrderStatus(orderId: number | string): Promise<{
  paid: boolean;
  pending: boolean;
  amountCents: number;
  paidAmountCents: number;
  transactionId?: number;
  paymentStatus?: string;
}> {
  const authToken = await authenticatePaymob();

  const orderRes = await fetch(`${PAYMOB_BASE}/ecommerce/orders/${orderId}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${authToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!orderRes.ok) {
    const errText = await orderRes.text();
    throw new Error(`Paymob order inquiry failed (${orderRes.status}): ${errText}`);
  }

  const orderData = (await orderRes.json()) as {
    id?: number;
    amount_cents?: number;
    paid_amount_cents?: number;
    payment_status?: string;
  };

  let transactionId: number | undefined;
  let txSuccess = false;
  let txPending = false;

  try {
    const txRes = await fetch(`${PAYMOB_BASE}/ecommerce/orders/transaction_inquiry`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ order_id: String(orderId) }),
    });
    if (txRes.ok) {
      const txData = (await txRes.json()) as {
        id?: number;
        success?: boolean;
        pending?: boolean;
      };
      transactionId = txData.id;
      txSuccess = Boolean(txData.success);
      txPending = Boolean(txData.pending);
    }
  } catch {
    // Non-fatal; fall back to orderData.paid_amount_cents
  }

  const paidCents = Number(orderData.paid_amount_cents ?? 0);
  const amountCents = Number(orderData.amount_cents ?? 0);
  const paid =
    txSuccess ||
    orderData.payment_status === 'PAID' ||
    (amountCents > 0 && paidCents >= amountCents);

  return {
    paid,
    pending: !paid && txPending,
    amountCents,
    paidAmountCents: paidCents,
    transactionId,
    paymentStatus: orderData.payment_status,
  };
}

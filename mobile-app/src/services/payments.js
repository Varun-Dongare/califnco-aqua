import { auth } from './firebase';

/**
 * Backend API client for secure Razorpay TEST MODE payments.
 * Configure EXPO_PUBLIC_PAYMENT_API_BASE in mobile-app/.env
 * (e.g. https://your-admin-app.vercel.app or http://<LAN-IP>:3000)
 *
 * Notice: No Razorpay Key Secret exists anywhere in the mobile app.
 */
export function getPaymentApiBase() {
  const raw = (process.env.EXPO_PUBLIC_PAYMENT_API_BASE || '').trim();
  return raw.replace(/\/+$/, '');
}

async function authHeaders() {
  if (!auth?.currentUser) {
    throw new Error('Please sign in again before completing payment.');
  }
  const idToken = await auth.currentUser.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };
}

async function postJson(path, body) {
  const base = getPaymentApiBase();
  if (!base) {
    const err = new Error(
      'Payment API URL (EXPO_PUBLIC_PAYMENT_API_BASE) is not configured yet in mobile-app/.env.'
    );
    err.code = 'payment-api/not-configured';
    throw err;
  }

  const headers = await authHeaders();
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data?.code || 'payment-api/error';
    err.data = data;
    throw err;
  }
  return data;
}

/**
 * Calls POST /api/create-razorpay-order
 * Server computes authoritative price from Firestore & creates a Pending order + Razorpay order_id.
 */
export async function createServerRazorpayOrder({
  items,
  couponCode,
  customerName,
  email,
  phone,
  address,
  coordinates,
}) {
  return postJson('/api/create-razorpay-order', {
    items: items.map((i) => ({ id: i.id, quantity: i.quantity })),
    couponCode: couponCode || '',
    customerName,
    email,
    phone,
    address,
    coordinates,
  });
}

/**
 * Calls POST /api/verify-razorpay-payment
 * Server checks HMAC-SHA256 signature & atomically confirms order + decrements stock.
 */
export async function verifyServerRazorpayPayment({
  orderId,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
}) {
  return postJson('/api/verify-razorpay-payment', {
    orderId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  });
}

/**
 * Calls POST /api/cancel-razorpay-order
 * Marks an unpaid Pending order as Cancelled or Payment Failed.
 */
export async function reportRazorpayOutcome({ orderId, outcome, reason }) {
  return postJson('/api/cancel-razorpay-order', {
    orderId,
    outcome, // 'cancelled' | 'failed'
    reason: reason || '',
  });
}

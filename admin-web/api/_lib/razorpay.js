import crypto from 'node:crypto';

/**
 * Server-side Razorpay TEST MODE helper.
 * Reads RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET ONLY from server environment variables.
 * Never imports into frontend bundles and hard-blocks live keys.
 */
export function getRazorpayConfig() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();

  if (!keyId || !keySecret) {
    const err = new Error('Razorpay server credentials are not configured in environment variables.');
    err.statusCode = 500;
    err.code = 'razorpay/not-configured';
    throw err;
  }

  // Strict TEST MODE safety gate
  if (!keyId.startsWith('rzp_test_')) {
    const err = new Error('Only Razorpay TEST MODE keys (rzp_test_*) are permitted in this environment.');
    err.statusCode = 500;
    err.code = 'razorpay/live-mode-blocked';
    throw err;
  }

  return { keyId, keySecret };
}

/**
 * Calls Razorpay Orders API directly using Basic Auth (no heavy SDK dependency).
 */
export async function createRazorpayOrder({ amountPaise, currency = 'INR', receipt, notes = {} }) {
  const { keyId, keySecret } = getRazorpayConfig();
  const authHeader = 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency,
      receipt,
      payment_capture: 1,
      notes,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.id) {
    const err = new Error(data?.error?.description || 'Failed to create Razorpay order.');
    err.statusCode = 502;
    err.code = 'razorpay/order-create-failed';
    throw err;
  }

  return { order: data, keyId };
}

/**
 * Verifies Razorpay Checkout signature using HMAC-SHA256 + timing-safe comparison.
 * Expected format per Razorpay docs: HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, key_secret)
 */
export function verifyRazorpaySignature({ orderId, paymentId, signature, secretOverride }) {
  if (
    typeof orderId !== 'string' ||
    typeof paymentId !== 'string' ||
    typeof signature !== 'string' ||
    !orderId ||
    !paymentId ||
    !signature
  ) {
    return false;
  }

  const keySecret = secretOverride ?? getRazorpayConfig().keySecret;
  const expectedHex = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const receivedBuf = Buffer.from(signature.trim(), 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

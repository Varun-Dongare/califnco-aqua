import { applyCors, requirePost, parseJsonBody } from './_lib/cors.js';
import { getFirebaseAdmin, verifyBearerToken } from './_lib/firebaseAdmin.js';
import { processPaymentVerification } from './_lib/verifyPaymentTx.js';

/**
 * POST /api/verify-razorpay-payment
 * Requires: Authorization: Bearer <Firebase ID Token>
 *
 * Verifies HMAC-SHA256 Razorpay signature using timingSafeEqual,
 * atomically marks order Paid/Confirmed & decrements stock inside a Firestore transaction.
 * Fully idempotent against duplicate callbacks.
 */
export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (!requirePost(req, res)) return;

  try {
    const decoded = await verifyBearerToken(req);
    const body = parseJsonBody(req);
    if (!body) {
      return res.status(400).json({ verified: false, error: 'Invalid JSON request body.' });
    }

    const { db, FieldValue } = getFirebaseAdmin();
    const userSnap = await db.collection('users').doc(decoded.uid).get();
    const isAdmin = userSnap.exists && userSnap.data()?.role === 'admin';

    const result = await processPaymentVerification({
      db,
      FieldValue,
      uid: decoded.uid,
      isAdmin,
      orderId: typeof body.orderId === 'string' ? body.orderId.trim() : '',
      razorpayOrderId: typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '',
      razorpayPaymentId: typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '',
      razorpaySignature: typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '',
    });

    return res.status(result.httpStatus).json(result.payload);
  } catch (err) {
    const code = err?.statusCode || 500;
    console.error('[verify-razorpay-payment]', err?.code || code, err?.message);
    return res.status(code).json({
      verified: false,
      code: err?.code || 'server/error',
      error: err?.message || 'Payment verification error.',
    });
  }
}

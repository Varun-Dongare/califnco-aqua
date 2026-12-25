import { applyCors, requirePost, parseJsonBody } from './_lib/cors.js';
import { getFirebaseAdmin, verifyBearerToken } from './_lib/firebaseAdmin.js';

/**
 * POST /api/cancel-razorpay-order
 * Marks an UNPAID pending order as 'Cancelled' or 'Payment Failed'.
 * Never overwrites an already Paid order and never modifies product stock.
 */
export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (!requirePost(req, res)) return;

  try {
    const decoded = await verifyBearerToken(req);
    const body = parseJsonBody(req);
    if (!body) {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }

    const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
    const outcome = body.outcome === 'failed' ? 'failed' : 'cancelled';
    const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : '';

    if (!orderId) {
      return res.status(400).json({ error: 'orderId is required.' });
    }

    const { db, FieldValue } = getFirebaseAdmin();
    const orderRef = db.collection('orders').doc(orderId);
    const snap = await orderRef.get();

    if (!snap.exists) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const order = snap.data();
    const userSnap = await db.collection('users').doc(decoded.uid).get();
    const isAdmin = userSnap.exists && userSnap.data()?.role === 'admin';

    if (order.userId !== decoded.uid && !isAdmin) {
      return res.status(403).json({ error: 'Not authorized to update this order.' });
    }

    // Never downgrade an already paid/confirmed order
    if (order.paymentStatus === 'Paid' || order.stockDecremented === true) {
      return res.status(409).json({
        error: 'Order is already paid and cannot be marked cancelled or failed.',
        paymentStatus: order.paymentStatus,
        status: order.status,
      });
    }

    const paymentStatus = outcome === 'failed' ? 'Failed' : 'Cancelled';
    const status = outcome === 'failed' ? 'Payment Failed' : 'Cancelled';

    await orderRef.update({
      paymentStatus,
      status,
      failureReason: reason || (outcome === 'failed' ? 'Payment failed at gateway.' : 'Checkout cancelled by user.'),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return res.status(200).json({
      success: true,
      orderId,
      paymentStatus,
      status,
    });
  } catch (err) {
    const code = err?.statusCode || 500;
    console.error('[cancel-razorpay-order]', err?.code || code, err?.message);
    return res.status(code).json({
      success: false,
      error: err?.message || 'Could not update order status.',
    });
  }
}

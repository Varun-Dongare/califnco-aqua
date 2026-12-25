import { applyCors, requirePost, parseJsonBody } from './_lib/cors.js';
import { getFirebaseAdmin, verifyBearerToken } from './_lib/firebaseAdmin.js';
import { computeAuthoritativePricing } from './_lib/pricing.js';
import { createRazorpayOrder } from './_lib/razorpay.js';

/**
 * POST /api/create-razorpay-order
 * Requires: Authorization: Bearer <Firebase ID Token>
 *
 * 1. Verifies Firebase ID token via Firebase Admin SDK.
 * 2. Reads user role/dealerStatus from Firestore `users/{uid}` (ignores client role claims).
 * 3. Reads authoritative prices & stock from Firestore `products/{id}`.
 * 4. Computes authoritative subtotal/discount/shipping/totalAmount.
 * 5. Creates a Razorpay TEST order via Razorpay Orders API.
 * 6. Saves a PENDING order in Firestore `orders/{orderId}`.
 * 7. Returns orderId + razorpayOrderId + public keyId (NEVER keySecret!).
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

    const {
      items: requestedItems,
      couponCode,
      customerName,
      email,
      phone,
      address,
      coordinates,
    } = body;

    if (!customerName?.trim() || !phone?.trim() || !address?.trim()) {
      return res.status(400).json({
        error: 'Customer name, phone number, and delivery address are required.',
      });
    }

    const { db, FieldValue } = getFirebaseAdmin();

    // Authoritative role check from Firestore
    const userSnap = await db.collection('users').doc(decoded.uid).get();
    const userProfile = userSnap.exists ? userSnap.data() : null;
    const isApprovedDealer = Boolean(
      userProfile && userProfile.role === 'dealer' && userProfile.dealerStatus === 'approved'
    );

    // Collect unique product IDs and fetch authoritative docs from Firestore
    const uniqueIds = [
      ...new Set(
        (Array.isArray(requestedItems) ? requestedItems : [])
          .map((i) => (typeof i?.id === 'string' ? i.id.trim() : ''))
          .filter(Boolean)
      ),
    ];

    if (uniqueIds.length === 0) {
      return res.status(400).json({ error: 'Cart is empty.' });
    }

    const refs = uniqueIds.map((id) => db.collection('products').doc(id));
    const snaps = await db.getAll(...refs);
    const productDocsById = new Map();
    for (const s of snaps) {
      if (s.exists) productDocsById.set(s.id, s.data());
    }

    const pricing = computeAuthoritativePricing({
      requestedItems,
      productDocsById,
      isApprovedDealer,
      couponCode,
    });

    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    const orderId = `CFN-${year}-${rand}${String(Date.now()).slice(-2)}`;

    const { order: rzpOrder, keyId } = await createRazorpayOrder({
      amountPaise: pricing.amountPaise,
      currency: 'INR',
      receipt: orderId,
      notes: {
        orderId,
        userId: decoded.uid,
        orderRole: pricing.orderRole,
      },
    });

    const orderRecord = {
      orderId,
      userId: decoded.uid,
      orderRole: pricing.orderRole,
      isBulkOrder: pricing.isBulkOrder,
      customerName: String(customerName).trim(),
      email: String(email || decoded.email || '').trim().toLowerCase(),
      phone: String(phone).trim(),
      address: String(address).trim(),
      coordinates:
        coordinates &&
        typeof coordinates.lat === 'number' &&
        typeof coordinates.lng === 'number'
          ? { lat: coordinates.lat, lng: coordinates.lng }
          : null,
      items: pricing.items,
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      appliedCoupon: pricing.appliedCoupon,
      shipping: pricing.shipping,
      totalAmount: pricing.totalAmount,
      currency: 'INR',
      razorpayOrderId: rzpOrder.id,
      razorpayPaymentId: '',
      paymentStatus: 'Pending',
      status: 'Pending Payment',
      stockDecremented: false,
      serverVerified: false,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    await db.collection('orders').doc(orderId).set(orderRecord);

    return res.status(201).json({
      success: true,
      orderId,
      razorpayOrderId: rzpOrder.id,
      keyId, // Public rzp_test_* ID only — secret NEVER returned
      currency: 'INR',
      amount: pricing.totalAmount,
      amountPaise: pricing.amountPaise,
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      appliedCoupon: pricing.appliedCoupon,
      shipping: pricing.shipping,
      totalAmount: pricing.totalAmount,
      orderRole: pricing.orderRole,
      paymentStatus: 'Pending',
      status: 'Pending Payment',
      items: pricing.items,
    });
  } catch (err) {
    const code = err?.statusCode || 500;
    console.error('[create-razorpay-order]', err?.code || code, err?.message);
    return res.status(code).json({
      success: false,
      code: err?.code || 'server/error',
      error: err?.message || 'Could not initialize payment order.',
    });
  }
}

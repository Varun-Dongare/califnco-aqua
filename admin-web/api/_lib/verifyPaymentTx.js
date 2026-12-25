import { verifyRazorpaySignature } from './razorpay.js';

/**
 * Core idempotent payment verification + atomic Firestore stock decrement.
 * Accepting `db`, `FieldValue`, and `signatureVerifier` makes this 100% unit-testable.
 */
export async function processPaymentVerification({
  db,
  FieldValue,
  uid,
  isAdmin = false,
  orderId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  signatureVerifier = verifyRazorpaySignature,
}) {
  if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return {
      httpStatus: 400,
      payload: {
        verified: false,
        code: 'payment/missing-fields',
        error: 'orderId, razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.',
      },
    };
  }

  const orderRef = db.collection('orders').doc(orderId);
  const preSnap = await orderRef.get();
  if (!preSnap.exists) {
    return {
      httpStatus: 404,
      payload: { verified: false, code: 'order/not-found', error: 'Order not found.' },
    };
  }

  const preOrder = preSnap.data();

  // Ownership check
  if (preOrder.userId !== uid && !isAdmin) {
    return {
      httpStatus: 403,
      payload: { verified: false, code: 'auth/forbidden', error: 'Not authorized to verify this order.' },
    };
  }

  // Ensure Razorpay order_id matches the one originally created for this order
  if (preOrder.razorpayOrderId !== razorpayOrderId) {
    return {
      httpStatus: 400,
      payload: {
        verified: false,
        code: 'payment/order-id-mismatch',
        error: 'Razorpay order ID does not match this order record.',
      },
    };
  }

  // Fast idempotency check (also re-checked inside transaction!)
  if (preOrder.paymentStatus === 'Paid' && preOrder.stockDecremented === true) {
    return {
      httpStatus: 200,
      payload: {
        verified: true,
        alreadyProcessed: true,
        orderId,
        razorpayPaymentId: preOrder.razorpayPaymentId,
        paymentStatus: 'Paid',
        status: preOrder.status,
        totalAmount: preOrder.totalAmount,
      },
    };
  }

  // Verify HMAC-SHA256 signature with timing-safe comparison
  const sigValid = signatureVerifier({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
  });

  if (!sigValid) {
    await orderRef.update({
      paymentStatus: 'Invalid Signature',
      status: 'Payment Failed',
      failureReason: 'Razorpay signature verification failed.',
      updatedAt: FieldValue.serverTimestamp(),
    });
    await db.collection('notifications').add({
      userId: preOrder.userId,
      title: `Payment Verification Failed: ${orderId}`,
      body: 'Signature mismatch detected. If money was deducted, contact support.',
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });
    return {
      httpStatus: 400,
      payload: {
        verified: false,
        code: 'payment/invalid-signature',
        paymentStatus: 'Invalid Signature',
        status: 'Payment Failed',
        error: 'Invalid Razorpay payment signature.',
      },
    };
  }

  // Atomic Firestore transaction: idempotent confirmation + stock check + stock decrement
  const txResult = await db.runTransaction(async (tx) => {
    const orderSnap = await tx.get(orderRef);
    const order = orderSnap.data();

    // Idempotency guard against concurrent duplicate callbacks
    if (order.paymentStatus === 'Paid' && order.stockDecremented === true) {
      return {
        alreadyProcessed: true,
        orderId,
        razorpayPaymentId: order.razorpayPaymentId,
        paymentStatus: 'Paid',
        status: order.status,
        totalAmount: order.totalAmount,
      };
    }

    // Read ALL product docs first (Firestore transactions require all reads before writes)
    const items = Array.isArray(order.items) ? order.items : [];
    const productReads = [];
    for (const item of items) {
      const pRef = db.collection('products').doc(item.id);
      const pSnap = await tx.get(pRef);
      productReads.push({ item, pRef, pSnap });
    }

    // Check stock availability for every item before mutating any doc
    for (const { item, pSnap } of productReads) {
      const currentStock = pSnap.exists ? Number(pSnap.data().stock ?? 0) : 0;
      if (!pSnap.exists || currentStock < Number(item.quantity)) {
        tx.update(orderRef, {
          paymentStatus: 'Needs Refund',
          status: 'Insufficient Stock',
          razorpayPaymentId,
          failureReason: `Insufficient stock for "${item.name}" (available: ${currentStock}, ordered: ${item.quantity}).`,
          serverVerified: true,
          stockDecremented: false,
          verifiedAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
        return {
          insufficientStock: true,
          itemName: item.name,
          availableStock: currentStock,
          requestedQty: item.quantity,
        };
      }
    }

    // Decrement stock atomically for every item
    for (const { item, pRef, pSnap } of productReads) {
      const nextStock = Number(pSnap.data().stock) - Number(item.quantity);
      tx.update(pRef, {
        stock: nextStock,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    // Mark order Paid + Confirmed
    tx.update(orderRef, {
      paymentStatus: 'Paid',
      status: 'Confirmed',
      razorpayPaymentId,
      serverVerified: true,
      stockDecremented: true,
      failureReason: '',
      verifiedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return {
      alreadyProcessed: false,
      orderId,
      razorpayPaymentId,
      paymentStatus: 'Paid',
      status: 'Confirmed',
      totalAmount: order.totalAmount,
    };
  });

  if (txResult.insufficientStock) {
    await db.collection('notifications').add({
      userId: preOrder.userId,
      title: `Action Needed: ${orderId} (Out of Stock)`,
      body: `Payment ${razorpayPaymentId} received, but "${txResult.itemName}" ran out of stock. A refund has been queued.`,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });
    return {
      httpStatus: 409,
      payload: {
        verified: false,
        code: 'order/insufficient-stock',
        paymentStatus: 'Needs Refund',
        status: 'Insufficient Stock',
        error: `Insufficient stock for "${txResult.itemName}". Available: ${txResult.availableStock}, requested: ${txResult.requestedQty}.`,
      },
    };
  }

  if (!txResult.alreadyProcessed) {
    await db.collection('notifications').add({
      userId: preOrder.userId,
      title: `Order Confirmed: ${orderId}`,
      body: `Payment verified (${razorpayPaymentId}) for ₹${Number(txResult.totalAmount).toLocaleString('en-IN')}.`,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });
  }

  return {
    httpStatus: 200,
    payload: {
      verified: true,
      ...txResult,
    },
  };
}

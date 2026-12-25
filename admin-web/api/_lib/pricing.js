/**
 * Pure server-side pricing & validation logic (authoritative catalog prices only).
 * Exported separately so automated unit tests can verify every edge case directly.
 */
export function computeAuthoritativePricing({
  requestedItems,
  productDocsById,
  isApprovedDealer,
  couponCode,
}) {
  if (!Array.isArray(requestedItems) || requestedItems.length === 0 || requestedItems.length > 100) {
    const err = new Error('Order must contain between 1 and 100 items.');
    err.statusCode = 400;
    err.code = 'order/invalid-items';
    throw err;
  }

  // Merge duplicate product IDs to prevent bypassing stock checks
  const qtyById = new Map();
  for (const raw of requestedItems) {
    const id = typeof raw?.id === 'string' ? raw.id.trim() : '';
    const qty = Number(raw?.quantity);
    if (!id || !Number.isInteger(qty) || qty <= 0 || qty > 1000) {
      const err = new Error('Each order item must have a valid product id and positive integer quantity.');
      err.statusCode = 400;
      err.code = 'order/invalid-item-qty';
      throw err;
    }
    qtyById.set(id, (qtyById.get(id) || 0) + qty);
  }

  const authoritativeItems = [];
  let subtotal = 0;

  for (const [id, quantity] of qtyById.entries()) {
    const product = productDocsById.get(id);
    if (!product || product.active === false) {
      const err = new Error(`Product "${id}" is unavailable.`);
      err.statusCode = 404;
      err.code = 'order/product-not-found';
      throw err;
    }

    const availableStock = Number(product.stock ?? 0);
    if (availableStock < quantity) {
      const err = new Error(
        `Insufficient stock for "${product.name}". Available: ${availableStock}, requested: ${quantity}.`
      );
      err.statusCode = 409;
      err.code = 'order/insufficient-stock';
      err.productId = id;
      err.availableStock = availableStock;
      throw err;
    }

    // Dealer wholesale pricing ONLY if server verified role=='dealer' && dealerStatus=='approved'
    if (isApprovedDealer && Number(product.moq || 1) > quantity) {
      const err = new Error(
        `Dealer MOQ not met for "${product.name}". Minimum order quantity is ${product.moq} units.`
      );
      err.statusCode = 400;
      err.code = 'order/moq-not-met';
      throw err;
    }

    const unitPrice = Number(isApprovedDealer ? product.wholesalePrice : product.price);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      const err = new Error(`Invalid catalog price for "${product.name}".`);
      err.statusCode = 500;
      err.code = 'order/invalid-catalog-price';
      throw err;
    }

    subtotal += unitPrice * quantity;
    authoritativeItems.push({
      id,
      sku: String(product.sku || ''),
      name: String(product.name || ''),
      category: String(product.category || ''),
      image: String(product.image || ''),
      price: unitPrice,
      quantity,
    });
  }

  // Validate coupon strictly server-side (ignore any client-sent discount amount)
  const cleanCoupon = String(couponCode || '').trim().toUpperCase();
  let discount = 0;
  let appliedCoupon = '';
  if (cleanCoupon === 'AQUA10') {
    discount = Math.round(subtotal * 0.1);
    appliedCoupon = 'AQUA10';
  }

  const shipping = subtotal >= 2000 ? 0 : 99;
  const totalAmount = Math.max(0, subtotal - discount + shipping);
  const amountPaise = Math.round(totalAmount * 100);

  if (amountPaise < 100) {
    const err = new Error('Minimum Razorpay order amount is ₹1.00.');
    err.statusCode = 400;
    err.code = 'order/amount-too-low';
    throw err;
  }

  return {
    items: authoritativeItems,
    subtotal,
    discount,
    shipping,
    totalAmount,
    amountPaise,
    appliedCoupon,
    orderRole: isApprovedDealer ? 'dealer' : 'customer',
    isBulkOrder: Boolean(isApprovedDealer),
  };
}

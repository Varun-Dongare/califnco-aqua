import React, { createContext, useContext, useState } from 'react';

const CartContext = createContext();

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  const addItem = (product, qty = 1, unitPrice = null) => {
    const effectivePrice = unitPrice ?? product.price;
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty, price: effectivePrice };
        return next;
      }
      return [
        ...prev,
        {
          id: product.id,
          sku: product.sku,
          name: product.name,
          category: product.category,
          image: product.image,
          price: effectivePrice,
          mrp: product.mrp || effectivePrice,
          moq: product.moq || 1,
          quantity: qty,
        },
      ];
    });
  };

  const updateQty = (productId, qty) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.id !== productId));
      return;
    }
    setItems((prev) => prev.map((i) => (i.id === productId ? { ...i, quantity: qty } : i)));
  };

  const removeItem = (productId) => {
    setItems((prev) => prev.filter((i) => i.id !== productId));
  };

  const clearCart = () => {
    setItems([]);
    setAppliedCoupon(null);
  };

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const discount = appliedCoupon
    ? appliedCoupon === 'AQUA10'
      ? Math.round(subtotal * 0.1)
      : 200
    : 0;

  const shipping = subtotal === 0 || subtotal >= 2000 ? 0 : 99;
  const total = Math.max(0, subtotal - discount + shipping);

  const applyCoupon = (code) => {
    const c = String(code || '').trim().toUpperCase();
    if (c === 'AQUA10') {
      setAppliedCoupon('AQUA10');
      return { ok: true, message: '10% referral discount applied!' };
    }
    if (c.startsWith('AQUA') || c.length >= 6) {
      setAppliedCoupon(c);
      return { ok: true, message: '₹200 referral credit applied!' };
    }
    return { ok: false, message: 'Invalid code. Try AQUA10 for 10% off.' };
  };

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        discount,
        shipping,
        total,
        appliedCoupon,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        applyCoupon,
        clearCoupon: () => setAppliedCoupon(null),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}

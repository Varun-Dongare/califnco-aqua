/**
 * Automated Payment Security & Logic Test Suite
 * Tests every critical requirement offline using Node's built-in assert/crypto:
 *  - Razorpay HMAC-SHA256 signature verification (timing-safe)
 *  - TEST MODE enforcement (blocks rzp_live_*)
 *  - Authoritative pricing (customer vs approved dealer vs MOQ vs coupon vs shipping)
 *  - Idempotency (duplicate verify callbacks decrement stock EXACTLY ONCE)
 *  - Insufficient stock (409, marks Needs Refund / Insufficient Stock, zero partial decrement)
 *  - Invalid signature rejection (400, marks Invalid Signature / Payment Failed, stock untouched)
 *  - Order ID mismatch & wrong-user forbidden checks
 *  - Static frontend secret-leak scan
 *
 * Run:
 *   node admin-web/api/__tests__/payment-security.test.mjs
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { verifyRazorpaySignature, getRazorpayConfig } from '../_lib/razorpay.js';
import { computeAuthoritativePricing } from '../_lib/pricing.js';
import { processPaymentVerification } from '../_lib/verifyPaymentTx.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '../../..');

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (err) {
    failed++;
    console.error(`[FAIL] ${name} — ${err.message}`);
  }
}

// Lightweight in-memory Firestore transactional mock
function createFakeDb(seed = {}) {
  const store = {
    orders: new Map(Object.entries(seed.orders || {})),
    products: new Map(Object.entries(seed.products || {})),
    notifications: [],
  };

  const makeRef = (col, id) => ({
    col,
    id,
    async get() {
      const data = store[col].get(id);
      return { exists: Boolean(data), data: () => (data ? structuredClone(data) : undefined) };
    },
    async update(patch) {
      const cur = store[col].get(id);
      if (!cur) throw new Error(`Doc missing: ${col}/${id}`);
      store[col].set(id, { ...cur, ...patch });
    },
  });

  return {
    store,
    collection(col) {
      return {
        doc: (id) => makeRef(col, id),
        async add(data) {
          if (col === 'notifications') store.notifications.push(data);
        },
      };
    },
    async runTransaction(fn) {
      const writes = [];
      const tx = {
        async get(ref) {
          return ref.get();
        },
        update(ref, patch) {
          writes.push({ ref, patch });
        },
      };
      const out = await fn(tx);
      for (const w of writes) {
        await w.ref.update(w.patch);
      }
      return out;
    },
  };
}

const FakeFieldValue = { serverTimestamp: () => 'SERVER_TS' };

const DUMMY_SECRET = 'dummy_test_secret_not_real';
const makeSig = (orderId, paymentId, secret = DUMMY_SECRET) =>
  crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');

// --- TEST SUITE ---

await test('HMAC-SHA256 accepts valid Razorpay signature', () => {
  const sig = makeSig('order_Test123', 'pay_Test456');
  assert.equal(
    verifyRazorpaySignature({
      orderId: 'order_Test123',
      paymentId: 'pay_Test456',
      signature: sig,
      secretOverride: DUMMY_SECRET,
    }),
    true
  );
});

await test('HMAC-SHA256 rejects tampered signature, orderId, wrong secret & bad length', () => {
  const sig = makeSig('order_Test123', 'pay_Test456');
  assert.equal(
    verifyRazorpaySignature({
      orderId: 'order_Test999',
      paymentId: 'pay_Test456',
      signature: sig,
      secretOverride: DUMMY_SECRET,
    }),
    false
  );
  assert.equal(
    verifyRazorpaySignature({
      orderId: 'order_Test123',
      paymentId: 'pay_Test456',
      signature: sig,
      secretOverride: 'wrong_secret',
    }),
    false
  );
  assert.equal(
    verifyRazorpaySignature({
      orderId: 'order_Test123',
      paymentId: 'pay_Test456',
      signature: 'short',
      secretOverride: DUMMY_SECRET,
    }),
    false
  );
});

await test('TEST MODE gate blocks rzp_live_* keys', () => {
  const oldId = process.env.RAZORPAY_KEY_ID;
  const oldSec = process.env.RAZORPAY_KEY_SECRET;
  try {
    process.env.RAZORPAY_KEY_ID = 'rzp_live_blocked';
    process.env.RAZORPAY_KEY_SECRET = DUMMY_SECRET;
    assert.throws(() => getRazorpayConfig(), /TEST MODE/);
  } finally {
    if (oldId === undefined) delete process.env.RAZORPAY_KEY_ID;
    else process.env.RAZORPAY_KEY_ID = oldId;
    if (oldSec === undefined) delete process.env.RAZORPAY_KEY_SECRET;
    else process.env.RAZORPAY_KEY_SECRET = oldSec;
  }
});

const sampleProducts = new Map([
  [
    'p01',
    {
      sku: 'CFN-PUR-101',
      name: 'AquaPure Pro 8L',
      category: 'Purifiers',
      image: 'purifier_ro_wall.jpg',
      price: 16499,
      wholesalePrice: 11499,
      moq: 3,
      stock: 10,
      active: true,
    },
  ],
  [
    'p31',
    {
      sku: 'CFN-FLT-401',
      name: 'PP Sediment Filter',
      category: 'Filters',
      image: 'filter_sediment_carbon.jpg',
      price: 249,
      wholesalePrice: 145,
      moq: 5,
      stock: 100,
      active: true,
    },
  ],
]);

await test('Authoritative pricing ignores client prices & computes customer retail + AQUA10', () => {
  const out = computeAuthoritativePricing({
    requestedItems: [{ id: 'p01', quantity: 1, price: 1 }], // spoofed price=1 ignored!
    productDocsById: sampleProducts,
    isApprovedDealer: false,
    couponCode: 'AQUA10',
  });
  assert.equal(out.items[0].price, 16499);
  assert.equal(out.subtotal, 16499);
  assert.equal(out.discount, 1650);
  assert.equal(out.shipping, 0);
  assert.equal(out.totalAmount, 14849);
  assert.equal(out.orderRole, 'customer');
});

await test('Approved dealer receives wholesale pricing & enforces MOQ', () => {
  assert.throws(
    () =>
      computeAuthoritativePricing({
        requestedItems: [{ id: 'p01', quantity: 2 }], // below MOQ=3
        productDocsById: sampleProducts,
        isApprovedDealer: true,
      }),
    /MOQ/
  );
  const out = computeAuthoritativePricing({
    requestedItems: [{ id: 'p01', quantity: 3 }],
    productDocsById: sampleProducts,
    isApprovedDealer: true,
  });
  assert.equal(out.items[0].price, 11499);
  assert.equal(out.totalAmount, 34497);
  assert.equal(out.orderRole, 'dealer');
  assert.equal(out.isBulkOrder, true);
});

await test('Duplicate item IDs are merged before stock check', () => {
  assert.throws(
    () =>
      computeAuthoritativePricing({
        requestedItems: [
          { id: 'p01', quantity: 6 },
          { id: 'p01', quantity: 6 }, // total 12 > stock 10
        ],
        productDocsById: sampleProducts,
        isApprovedDealer: false,
      }),
    /Insufficient stock/
  );
});

await test('Invalid signature marks order Invalid Signature / Payment Failed and leaves stock untouched', async () => {
  const db = createFakeDb({
    products: { p01: { name: 'AquaPure Pro 8L', stock: 10 } },
    orders: {
      'CFN-1': {
        orderId: 'CFN-1',
        userId: 'u1',
        razorpayOrderId: 'order_1',
        paymentStatus: 'Pending',
        status: 'Pending Payment',
        stockDecremented: false,
        totalAmount: 16499,
        items: [{ id: 'p01', name: 'AquaPure Pro 8L', quantity: 2 }],
      },
    },
  });

  const res = await processPaymentVerification({
    db,
    FieldValue: FakeFieldValue,
    uid: 'u1',
    orderId: 'CFN-1',
    razorpayOrderId: 'order_1',
    razorpayPaymentId: 'pay_1',
    razorpaySignature: 'bad_sig',
    signatureVerifier: (args) => verifyRazorpaySignature({ ...args, secretOverride: DUMMY_SECRET }),
  });

  assert.equal(res.httpStatus, 400);
  assert.equal(db.store.orders.get('CFN-1').paymentStatus, 'Invalid Signature');
  assert.equal(db.store.orders.get('CFN-1').status, 'Payment Failed');
  assert.equal(db.store.products.get('p01').stock, 10);
});

await test('Payment verification confirms order, decrements stock ONCE, and is idempotent on replay', async () => {
  const db = createFakeDb({
    products: { p01: { name: 'AquaPure Pro 8L', stock: 10 } },
    orders: {
      'CFN-2': {
        orderId: 'CFN-2',
        userId: 'u1',
        razorpayOrderId: 'order_2',
        paymentStatus: 'Pending',
        status: 'Pending Payment',
        stockDecremented: false,
        totalAmount: 32998,
        items: [{ id: 'p01', name: 'AquaPure Pro 8L', quantity: 2 }],
      },
    },
  });
  const sig = makeSig('order_2', 'pay_2');

  const first = await processPaymentVerification({
    db,
    FieldValue: FakeFieldValue,
    uid: 'u1',
    orderId: 'CFN-2',
    razorpayOrderId: 'order_2',
    razorpayPaymentId: 'pay_2',
    razorpaySignature: sig,
    signatureVerifier: (args) => verifyRazorpaySignature({ ...args, secretOverride: DUMMY_SECRET }),
  });
  assert.equal(first.httpStatus, 200);
  assert.equal(first.payload.alreadyProcessed, false);
  assert.equal(db.store.products.get('p01').stock, 8);
  assert.equal(db.store.orders.get('CFN-2').paymentStatus, 'Paid');
  assert.equal(db.store.orders.get('CFN-2').status, 'Confirmed');

  // Replay identical callback — MUST NOT decrement stock a second time!
  const second = await processPaymentVerification({
    db,
    FieldValue: FakeFieldValue,
    uid: 'u1',
    orderId: 'CFN-2',
    razorpayOrderId: 'order_2',
    razorpayPaymentId: 'pay_2',
    razorpaySignature: sig,
    signatureVerifier: (args) => verifyRazorpaySignature({ ...args, secretOverride: DUMMY_SECRET }),
  });
  assert.equal(second.httpStatus, 200);
  assert.equal(second.payload.alreadyProcessed, true);
  assert.equal(db.store.products.get('p01').stock, 8);
  assert.equal(db.store.notifications.length, 1);
});

await test('Insufficient stock during verify marks Needs Refund / Insufficient Stock with zero partial decrement', async () => {
  const db = createFakeDb({
    products: {
      p01: { name: 'AquaPure Pro 8L', stock: 5 },
      p31: { name: 'PP Sediment Filter', stock: 1 }, // not enough for qty 3
    },
    orders: {
      'CFN-3': {
        orderId: 'CFN-3',
        userId: 'u1',
        razorpayOrderId: 'order_3',
        paymentStatus: 'Pending',
        status: 'Pending Payment',
        stockDecremented: false,
        totalAmount: 17000,
        items: [
          { id: 'p01', name: 'AquaPure Pro 8L', quantity: 1 },
          { id: 'p31', name: 'PP Sediment Filter', quantity: 3 },
        ],
      },
    },
  });

  const res = await processPaymentVerification({
    db,
    FieldValue: FakeFieldValue,
    uid: 'u1',
    orderId: 'CFN-3',
    razorpayOrderId: 'order_3',
    razorpayPaymentId: 'pay_3',
    razorpaySignature: makeSig('order_3', 'pay_3'),
    signatureVerifier: (args) => verifyRazorpaySignature({ ...args, secretOverride: DUMMY_SECRET }),
  });

  assert.equal(res.httpStatus, 409);
  assert.equal(db.store.orders.get('CFN-3').paymentStatus, 'Needs Refund');
  assert.equal(db.store.orders.get('CFN-3').status, 'Insufficient Stock');
  assert.equal(db.store.products.get('p01').stock, 5); // untouched!
  assert.equal(db.store.products.get('p31').stock, 1); // untouched!
});

await test('Cross-user verify call is rejected with 403 Forbidden', async () => {
  const db = createFakeDb({
    products: { p01: { name: 'AquaPure Pro 8L', stock: 10 } },
    orders: {
      'CFN-4': {
        orderId: 'CFN-4',
        userId: 'owner_uid',
        razorpayOrderId: 'order_4',
        paymentStatus: 'Pending',
        status: 'Pending Payment',
        stockDecremented: false,
        totalAmount: 16499,
        items: [{ id: 'p01', name: 'AquaPure Pro 8L', quantity: 1 }],
      },
    },
  });
  const res = await processPaymentVerification({
    db,
    FieldValue: FakeFieldValue,
    uid: 'attacker_uid',
    orderId: 'CFN-4',
    razorpayOrderId: 'order_4',
    razorpayPaymentId: 'pay_4',
    razorpaySignature: makeSig('order_4', 'pay_4'),
    signatureVerifier: (args) => verifyRazorpaySignature({ ...args, secretOverride: DUMMY_SECRET }),
  });
  assert.equal(res.httpStatus, 403);
});

await test('Static check: RAZORPAY_KEY_SECRET & private key never appear in mobile-app/src or admin-web/src', () => {
  const dirs = [
    path.join(repoRoot, 'mobile-app', 'src'),
    path.join(repoRoot, 'admin-web', 'src'),
  ];
  const forbidden = ['RAZORPAY_KEY_SECRET', 'FIREBASE_PRIVATE_KEY', 'FIREBASE_SERVICE_ACCOUNT_JSON'];

  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        for (const token of forbidden) {
          assert.equal(text.includes(token), false, `Forbidden server secret ref "${token}" found in ${full}`);
        }
      }
    }
  };
  dirs.forEach(walk);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);

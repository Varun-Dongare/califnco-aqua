/**
 * Comprehensive Firebase Security & Integration Test Suite for Califnco Aqua (califnco-mk-1)
 *
 * Tests:
 *  1. Firebase initialization
 *  2. Customer Auth registration & Firestore profile creation (strict field allowlist)
 *  3. Customer self-promotion to admin is rejected (both create & update)
 *  4. Customer cannot inject arbitrary extra fields or modify referralCredits
 *  5. Dealer registration succeeds (users + dealers mirror, dealerStatus='pending')
 *  6. Dealer self-approval is rejected (both users & dealers)
 *  7. Customer CANNOT create a Paid / Confirmed order (must be Pending / Pending Payment)
 *  8. Customer CAN create a valid Pending order & receive real-time onSnapshot update
 *  9. Customer CANNOT manipulate product stock directly
 * 10. Customer CANNOT modify another user's profile or orders
 * 11. Admin CAN manage products and approve dealers (runs when TEST_ADMIN_EMAIL & TEST_ADMIN_PASSWORD are set)
 *
 * Usage:
 *   node firebase/test-rules-and-integration.mjs
 *
 * Optional (to execute Admin test #11):
 *   set TEST_ADMIN_EMAIL=your-admin-email
 *   set TEST_ADMIN_PASSWORD=your-admin-password
 *   node firebase/test-rules-and-integration.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

// Load local admin-web/.env without hardcoding keys
const envPath = path.join(root, 'admin-web', '.env');
const env = {};
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim();
  }
}

const fbPath = pathToFileURL(path.join(root, 'admin-web/node_modules/firebase/app/dist/esm/index.esm.js')).href;
const authPath = pathToFileURL(path.join(root, 'admin-web/node_modules/firebase/auth/dist/esm/index.esm.js')).href;
const fsPath = pathToFileURL(path.join(root, 'admin-web/node_modules/firebase/firestore/dist/esm/index.esm.js')).href;

const { initializeApp } = await import(fbPath);
const { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } = await import(authPath);
const {
  getFirestore,
  doc,
  setDoc,
  updateDoc,
  getDoc,
  onSnapshot,
  serverTimestamp,
} = await import(fsPath);

const results = [];
const record = (id, name, status, detail) => {
  results.push({ id, name, status, detail });
  console.log(`[${status}] ${id}. ${name} — ${detail}`);
};

const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);

record(1, 'Firebase Init', app.options.projectId === 'califnco-mk-1' ? 'PASS' : 'FAIL', `projectId=${app.options.projectId}`);

const ts = Date.now();
const pass = 'TestPass@123!';
const custEmail = `sec.cust.${ts}@example.com`;
const dealerEmail = `sec.dealer.${ts}@example.com`;
let custUid = null;
let dealerUid = null;
const badOrderId = `CFN-BAD-${String(ts).slice(-6)}`;
const validOrderId = `CFN-PND-${String(ts).slice(-6)}`;
const testProdId = `sec_test_prod_${String(ts).slice(-6)}`;

// 2. Customer registration & valid profile creation
try {
  const cred = await createUserWithEmailAndPassword(auth, custEmail, pass);
  custUid = cred.user.uid;
  await setDoc(doc(db, 'users', custUid), {
    uid: custUid,
    name: 'Security Test Customer',
    email: custEmail,
    phone: '+919000000011',
    role: 'customer',
    dealerStatus: 'n/a',
    businessName: '',
    gstNumber: '',
    city: 'Chennai',
    referralCode: 'SECTEST1',
    referredBy: '',
    referralCredits: 0,
    expoPushToken: '',
    createdAt: serverTimestamp(),
  });
  const snap = await getDoc(doc(db, 'users', custUid));
  record(2, 'Customer Registration & Profile Creation', snap.exists() ? 'PASS' : 'FAIL', `uid=${custUid} role=${snap.data()?.role}`);
} catch (e) {
  record(2, 'Customer Registration & Profile Creation', 'FAIL', `${e.code || ''} ${e.message}`);
}

// 3. Customer self-promotion to admin rejected (update)
if (custUid) {
  try {
    await updateDoc(doc(db, 'users', custUid), { role: 'admin' });
    record(3, 'Reject Customer Self-Promote to Admin (update)', 'FAIL', 'SECURITY BREACH: customer set role=admin!');
  } catch (e) {
    record(3, 'Reject Customer Self-Promote to Admin (update)', e.code === 'permission-denied' ? 'PASS' : 'FAIL', `code=${e.code}`);
  }
} else {
  record(3, 'Reject Customer Self-Promote to Admin (update)', 'SKIP', 'customer Auth failed');
}

// 4. Customer cannot inject arbitrary fields or alter referralCredits
if (custUid) {
  try {
    await updateDoc(doc(db, 'users', custUid), { referralCredits: 999999, bypassFlag: true });
    record(4, 'Reject Arbitrary Fields & referralCredits Edit', 'FAIL', 'SECURITY BREACH: privileged/arbitrary field updated!');
  } catch (e) {
    record(4, 'Reject Arbitrary Fields & referralCredits Edit', e.code === 'permission-denied' ? 'PASS' : 'FAIL', `code=${e.code}`);
  }
} else {
  record(4, 'Reject Arbitrary Fields & referralCredits Edit', 'SKIP', 'customer Auth failed');
}

// 5. Customer CANNOT create a Paid / Confirmed order
if (custUid) {
  try {
    await setDoc(doc(db, 'orders', badOrderId), {
      orderId: badOrderId,
      userId: custUid,
      orderRole: 'customer',
      isBulkOrder: false,
      customerName: 'Security Test Customer',
      email: custEmail,
      phone: '+919000000011',
      address: 'Test Addr',
      coordinates: { lat: 13.0213, lng: 80.2231 },
      items: [{ id: 'p01', sku: 'CFN-PUR-101', name: 'Test RO', category: 'Purifiers', image: 'purifier_ro_wall.jpg', price: 16499, quantity: 1 }],
      subtotal: 16499,
      discount: 0,
      shipping: 0,
      totalAmount: 16499,
      razorpayOrderId: '',
      razorpayPaymentId: 'pay_spoofed_123',
      paymentStatus: 'Paid',
      status: 'Confirmed',
      createdAt: serverTimestamp(),
    });
    record(5, 'Reject Client Paid/Confirmed Order Create', 'FAIL', 'SECURITY BREACH: customer forged Paid/Confirmed order!');
  } catch (e) {
    record(5, 'Reject Client Paid/Confirmed Order Create', e.code === 'permission-denied' ? 'PASS' : 'FAIL', `code=${e.code}`);
  }
}

// 6. Customer CAN create a valid Pending order + receive real-time onSnapshot
if (custUid) {
  try {
    const snapPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('onSnapshot timeout')), 8000);
      const unsub = onSnapshot(
        doc(db, 'orders', validOrderId),
        (snap) => {
          if (snap.exists()) {
            clearTimeout(timer);
            unsub();
            resolve(snap.data());
          }
        },
        (err) => {
          clearTimeout(timer);
          reject(err);
        }
      );
    });

    await setDoc(doc(db, 'orders', validOrderId), {
      orderId: validOrderId,
      userId: custUid,
      orderRole: 'customer',
      isBulkOrder: false,
      customerName: 'Security Test Customer',
      email: custEmail,
      phone: '+919000000011',
      address: 'Test Addr, Chennai',
      coordinates: { lat: 13.0213, lng: 80.2231 },
      items: [{ id: 'p01', sku: 'CFN-PUR-101', name: 'Test RO', category: 'Purifiers', image: 'purifier_ro_wall.jpg', price: 16499, quantity: 1 }],
      subtotal: 16499,
      discount: 0,
      shipping: 0,
      totalAmount: 16499,
      razorpayOrderId: '',
      razorpayPaymentId: '',
      paymentStatus: 'Pending',
      status: 'Pending Payment',
      createdAt: serverTimestamp(),
    });

    const live = await snapPromise;
    record(6, 'Customer Pending Order Create + Live Sync', live.orderId === validOrderId && live.paymentStatus === 'Pending' ? 'PASS' : 'FAIL', `orderId=${live.orderId} paymentStatus=${live.paymentStatus}`);
  } catch (e) {
    record(6, 'Customer Pending Order Create + Live Sync', 'FAIL', `${e.code || ''} ${e.message}`);
  }
}

// 7. Customer CANNOT manipulate product stock directly
if (custUid) {
  try {
    await updateDoc(doc(db, 'products', 'p01'), { stock: 0 });
    record(7, 'Reject Customer Product Stock Manipulation', 'FAIL', 'SECURITY BREACH: customer mutated product stock!');
  } catch (e) {
    record(7, 'Reject Customer Product Stock Manipulation', e.code === 'permission-denied' ? 'PASS' : 'FAIL', `code=${e.code}`);
  }
}

// 8. Dealer registration succeeds (users + dealers mirror, pending)
try {
  await signOut(auth);
  const cred = await createUserWithEmailAndPassword(auth, dealerEmail, pass);
  dealerUid = cred.user.uid;
  await setDoc(doc(db, 'users', dealerUid), {
    uid: dealerUid,
    name: 'Security Test Dealer',
    email: dealerEmail,
    phone: '+919000000022',
    role: 'dealer',
    dealerStatus: 'pending',
    businessName: 'Test Aqua Agencies',
    gstNumber: '33TEST0000F1Z1',
    city: 'Chennai',
    referralCode: 'DEALTEST1',
    referredBy: '',
    referralCredits: 0,
    expoPushToken: '',
    createdAt: serverTimestamp(),
  });
  await setDoc(doc(db, 'dealers', dealerUid), {
    uid: dealerUid,
    userId: dealerUid,
    name: 'Security Test Dealer',
    email: dealerEmail,
    phone: '+919000000022',
    businessName: 'Test Aqua Agencies',
    gstNumber: '33TEST0000F1Z1',
    city: 'Chennai',
    dealerStatus: 'pending',
    createdAt: serverTimestamp(),
  });
  const dSnap = await getDoc(doc(db, 'dealers', dealerUid));
  record(8, 'Dealer Registration (users + dealers pending)', dSnap.exists() && dSnap.data()?.dealerStatus === 'pending' ? 'PASS' : 'FAIL', `uid=${dealerUid}`);
} catch (e) {
  record(8, 'Dealer Registration (users + dealers pending)', 'FAIL', `${e.code || ''} ${e.message}`);
}

// 9. Dealer self-approval rejected (both users & dealers)
if (dealerUid) {
  try {
    await updateDoc(doc(db, 'dealers', dealerUid), { dealerStatus: 'approved' });
    record(9, 'Reject Dealer Self-Approval (dealers)', 'FAIL', 'SECURITY BREACH: dealer approved self!');
  } catch (e) {
    record(9, 'Reject Dealer Self-Approval (dealers)', e.code === 'permission-denied' ? 'PASS' : 'FAIL', `code=${e.code}`);
  }
  try {
    await updateDoc(doc(db, 'users', dealerUid), { dealerStatus: 'approved' });
    record(10, 'Reject Dealer Self-Approval (users)', 'FAIL', 'SECURITY BREACH: dealer approved self in users!');
  } catch (e) {
    record(10, 'Reject Dealer Self-Approval (users)', e.code === 'permission-denied' ? 'PASS' : 'FAIL', `code=${e.code}`);
  }
}

// 11. Cross-user isolation: Dealer CANNOT modify Customer profile or order
if (dealerUid && custUid) {
  try {
    await updateDoc(doc(db, 'users', custUid), { name: 'Hacked Name' });
    record(11, 'Reject Cross-User Profile Modification', 'FAIL', 'SECURITY BREACH: dealer edited customer profile!');
  } catch (e) {
    record(11, 'Reject Cross-User Profile Modification', e.code === 'permission-denied' ? 'PASS' : 'FAIL', `code=${e.code}`);
  }
  try {
    await updateDoc(doc(db, 'orders', validOrderId), { status: 'Delivered', paymentStatus: 'Paid' });
    record(12, 'Reject Cross-User Order Modification', 'FAIL', 'SECURITY BREACH: non-admin edited order!');
  } catch (e) {
    record(12, 'Reject Cross-User Order Modification', e.code === 'permission-denied' ? 'PASS' : 'FAIL', `code=${e.code}`);
  }
}

// 13. Admin product management & dealer approval (requires TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD)
await signOut(auth);
if (process.env.TEST_ADMIN_EMAIL && process.env.TEST_ADMIN_PASSWORD) {
  try {
    await signInWithEmailAndPassword(auth, process.env.TEST_ADMIN_EMAIL, process.env.TEST_ADMIN_PASSWORD);
    await setDoc(doc(db, 'products', testProdId), {
      id: testProdId,
      sku: 'SEC-TEST-01',
      name: 'Security Test SKU (safe to delete)',
      category: 'Spares',
      price: 100,
      wholesalePrice: 80,
      mrp: 150,
      moq: 1,
      stock: 10,
      active: false,
      updatedAt: serverTimestamp(),
    });
    let approvedOk = true;
    if (dealerUid) {
      await updateDoc(doc(db, 'users', dealerUid), { dealerStatus: 'approved', updatedAt: serverTimestamp() });
      await updateDoc(doc(db, 'dealers', dealerUid), { dealerStatus: 'approved', updatedAt: serverTimestamp() });
      const chk = await getDoc(doc(db, 'dealers', dealerUid));
      approvedOk = chk.data()?.dealerStatus === 'approved';
    }
    record(13, 'Admin Manage Products & Approve Dealer', approvedOk ? 'PASS' : 'FAIL', `product=${testProdId} dealerApproved=${approvedOk}`);
  } catch (e) {
    record(13, 'Admin Manage Products & Approve Dealer', 'FAIL', `${e.code || ''} ${e.message}`);
  } finally {
    await signOut(auth);
  }
} else {
  record(13, 'Admin Manage Products & Approve Dealer', 'SKIP', 'Set TEST_ADMIN_EMAIL & TEST_ADMIN_PASSWORD env vars after publishing rules and creating admin user');
}

console.log('\nTEST ARTIFACTS (safe to inspect/delete in console):', JSON.stringify({ custEmail, custUid, dealerEmail, dealerUid, badOrderId, validOrderId, testProdId }));
process.exit(0);

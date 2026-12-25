/**
 * One-command Firestore Seed Script for Califnco Aqua Commerce
 * Populates all 52 water purifier products into Firestore `products` collection.
 *
 * Usage:
 *   1. Copy your Firebase web config into env vars (or edit defaults below).
 *   2. Temporarily allow writes in Firestore rules (or sign in as admin email/password).
 *   3. Run:
 *        node firebase/seed.mjs
 */

import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  setDoc,
  serverTimestamp,
  collection,
  addDoc,
} from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY || 'REPLACE_WITH_API_KEY',
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || 'REPLACE_WITH_PROJECT.firebaseapp.com',
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || 'REPLACE_WITH_PROJECT_ID',
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || 'REPLACE_WITH_PROJECT.appspot.com',
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || 'REPLACE_WITH_SENDER_ID',
  appId: process.env.VITE_FIREBASE_APP_ID || 'REPLACE_WITH_APP_ID',
};

if (firebaseConfig.apiKey.startsWith('REPLACE_')) {
  console.error('❌ Set VITE_FIREBASE_* environment variables before running seed.mjs.');
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

async function run() {
  if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
    console.log(`🔐 Signing in as ${process.env.SEED_ADMIN_EMAIL}...`);
    await signInWithEmailAndPassword(auth, process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_PASSWORD);
  }

  const catalogPath = path.join(__dirname, '..', 'shared', 'products-catalog.json');
  const products = JSON.parse(fs.readFileSync(catalogPath, 'utf-8'));

  console.log(`📦 Seeding ${products.length} water purifier products...`);
  for (const product of products) {
    await setDoc(doc(db, 'products', product.id), {
      ...product,
      image: product.image.replace(/\.png$/i, '.jpg'),
      active: true,
      updatedAt: serverTimestamp(),
    });
  }
  console.log(`✅ Successfully seeded ${products.length} products.`);

  if (process.env.SEED_SAMPLE_DATA === 'true') {
    console.log('🧪 Seeding sample service booking & demo order...');
    await addDoc(collection(db, 'serviceBookings'), {
      bookingId: 'SRV-1001',
      userId: 'demo-customer',
      customerName: 'Arjun Krishnan',
      phone: '+919840123456',
      email: 'arjun@example.com',
      productName: 'Califnco AquaPure Pro 8L RO+UV+UF+Copper',
      serviceType: 'Filter Change',
      preferredDate: '2026-12-28',
      timeSlot: '10:00 AM - 12:00 PM',
      address: '14 Anna Salai, Saidapet, Chennai 600015',
      notes: 'Annual pre-filter and RO membrane check',
      status: 'Open',
      technician: '',
      createdAt: serverTimestamp(),
    });
    console.log('✅ Sample service booking added.');
  }

  process.exit(0);
}

run().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});

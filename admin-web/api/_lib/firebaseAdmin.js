import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

function loadCredential() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    if (parsed.private_key) {
      parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
    }
    return cert(parsed);
  }

  const projectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    const err = new Error(
      'Firebase Admin SDK credentials are missing. Configure FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY (or FIREBASE_SERVICE_ACCOUNT_JSON).'
    );
    err.statusCode = 500;
    err.code = 'firebase-admin/not-configured';
    throw err;
  }

  return cert({ projectId, clientEmail, privateKey });
}

export function getFirebaseAdmin() {
  const app = getApps().length
    ? getApps()[0]
    : initializeApp({
        credential: loadCredential(),
        projectId: process.env.FIREBASE_PROJECT_ID || undefined,
      });

  return {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
    FieldValue,
  };
}

/**
 * Verifies the caller's Firebase ID token from Authorization: Bearer <token>.
 */
export async function verifyBearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || '';
  if (!header.startsWith('Bearer ')) {
    const err = new Error('Missing or invalid Authorization Bearer token.');
    err.statusCode = 401;
    err.code = 'auth/missing-token';
    throw err;
  }

  const idToken = header.slice('Bearer '.length).trim();
  if (!idToken) {
    const err = new Error('Empty Firebase ID token.');
    err.statusCode = 401;
    err.code = 'auth/empty-token';
    throw err;
  }

  const { auth } = getFirebaseAdmin();
  try {
    return await auth.verifyIdToken(idToken);
  } catch {
    const err = new Error('Invalid or expired Firebase ID token.');
    err.statusCode = 401;
    err.code = 'auth/invalid-token';
    throw err;
  }
}

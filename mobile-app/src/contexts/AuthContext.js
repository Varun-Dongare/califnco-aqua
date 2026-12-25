import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../services/firebase';
import { registerForPushNotificationsAsync } from '../services/notifications';

const AuthContext = createContext();

function makeReferralCode(name = 'AQUA') {
  const prefix = name.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() || 'AQUA';
  return `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;
}

function formatAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists.';
  }
  if (code === 'auth/weak-password') {
    return 'Password should be at least 6 characters.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error. Please check your internet connection.';
  }
  if (code === 'permission-denied') {
    return 'Permission denied by Firestore rules. Please verify your account setup.';
  }
  return err?.message || 'Authentication failed.';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Local preview demo state when Firebase .env is not yet filled
  const [demoOrders, setDemoOrders] = useState([]);
  const [demoBookings, setDemoBookings] = useState([]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    let unsubProfile = null;
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (fbUser && db) {
        // Real-time listener on user profile (dealerStatus unlocks live when Admin approves!)
        unsubProfile = onSnapshot(
          doc(db, 'users', fbUser.uid),
          (snap) => {
            if (snap.exists()) {
              setProfile({ id: snap.id, ...snap.data() });
            } else {
              setProfile(null);
            }
            setLoading(false);
          },
          () => {
            setProfile(null);
            setLoading(false);
          }
        );
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const signIn = async (email, password) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase is not configured yet. Add keys to mobile-app/.env or tap Demo Preview.');
    }
    try {
      return await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  const signUp = async ({ email, password, name, phone, role, businessName, gstNumber, city, referredBy }) => {
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error('Firebase is not configured yet. Add keys to mobile-app/.env or tap Demo Preview.');
    }

    // Strict role allowlist: normal signup can NEVER create an admin account.
    const safeRole = role === 'dealer' ? 'dealer' : 'customer';
    const safeDealerStatus = safeRole === 'dealer' ? 'pending' : 'n/a';

    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const pushToken = await registerForPushNotificationsAsync();
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();
      const cleanPhone = phone.trim();
      const cleanBusiness = businessName?.trim() || '';
      const cleanGst = gstNumber?.trim().toUpperCase() || '';
      const cleanCity = city?.trim() || 'Chennai';

      const docData = {
        uid: cred.user.uid,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: safeRole,
        dealerStatus: safeDealerStatus,
        businessName: cleanBusiness,
        gstNumber: cleanGst,
        city: cleanCity,
        referralCode: makeReferralCode(cleanName),
        referredBy: referredBy?.trim().toUpperCase() || '',
        referralCredits: 0, // Credits are awarded only by trusted admin/backend verification
        expoPushToken: pushToken || '',
        createdAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'users', cred.user.uid), docData);

      // Mirror dealer applications into `dealers/{uid}` with pending status
      if (safeRole === 'dealer') {
        await setDoc(doc(db, 'dealers', cred.user.uid), {
          uid: cred.user.uid,
          userId: cred.user.uid,
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          businessName: cleanBusiness,
          gstNumber: cleanGst,
          city: cleanCity,
          dealerStatus: 'pending',
          createdAt: serverTimestamp(),
        });
      }

      return cred;
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  const enterDemo = (role = 'customer') => {
    setUser({ uid: `demo-${role}`, email: `${role}@demo.califnco.com`, isDemo: true });
    setProfile({
      id: `demo-${role}`,
      name: role === 'dealer' ? 'Sri Murugan Agencies' : 'Varun Demo',
      email: `${role}@demo.califnco.com`,
      phone: '+919840123456',
      role,
      dealerStatus: role === 'dealer' ? 'approved' : 'n/a',
      businessName: role === 'dealer' ? 'Sri Murugan Water Agencies' : '',
      gstNumber: role === 'dealer' ? '33ABCDE1234F1Z5' : '',
      city: 'Chennai',
      referralCode: 'AQUA4821',
      referralCredits: 200,
    });
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth && user && !user.isDemo) {
      await signOut(auth);
    }
    setUser(null);
    setProfile(null);
  };

  const isDealer = profile?.role === 'dealer';
  const isApprovedDealer = isDealer && profile?.dealerStatus === 'approved';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isDealer,
        isApprovedDealer,
        signIn,
        signUp,
        enterDemo,
        logout,
        demoOrders,
        setDemoOrders,
        demoBookings,
        setDemoBookings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

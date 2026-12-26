import React, { useEffect, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  UserCheck,
  Wrench,
  Package,
  Bell,
  LogOut,
  Sun,
  Moon,
  Droplets,
  Wifi,
  WifiOff,
  Menu,
  X,
} from 'lucide-react';
import { auth, db, isFirebaseConfigured } from './lib/firebase';
import { sendEmailNotification, sendSmsNotification } from './lib/notifications';
import seedProductsData from './data/products-catalog.json';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import OrdersPage from './pages/OrdersPage';
import CustomersPage from './pages/CustomersPage';
import DealersPage from './pages/DealersPage';
import ServiceDeskPage from './pages/ServiceDeskPage';
import CatalogPage from './pages/CatalogPage';
import NotificationsPage from './pages/NotificationsPage';

const DEMO_ORDERS = [
  {
    id: 'ord-demo-1',
    orderId: 'CFN-2026-4102',
    orderRole: 'customer',
    customerName: 'Karthik Subramanian',
    email: 'karthik.s@example.com',
    phone: '+919840123456',
    address: '24 Mount Road, Saidapet, Chennai 600015',
    coordinates: { lat: 13.0213, lng: 80.2231 },
    razorpayPaymentId: 'pay_TestQ92XkL100',
    paymentStatus: 'Paid',
    status: 'Confirmed',
    totalAmount: 16499,
    discount: 0,
    items: [
      {
        id: 'p01',
        name: 'Califnco AquaPure Pro 8L RO+UV+UF+Copper',
        category: 'Purifiers',
        quantity: 1,
        price: 16499,
        image: 'purifier_ro_wall.jpg',
      },
    ],
    createdAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
  },
  {
    id: 'ord-demo-2',
    orderId: 'CFN-2026-4099',
    orderRole: 'dealer',
    customerName: 'Sri Murugan Water Agencies',
    email: 'orders@srimuruganwater.in',
    phone: '+919841223344',
    address: '88 Industrial Estate, Guindy, Chennai 600032',
    coordinates: { lat: 13.0067, lng: 80.2206 },
    razorpayPaymentId: 'pay_TestZ88MnA219',
    paymentStatus: 'Paid',
    status: 'Packed',
    totalAmount: 57495,
    discount: 0,
    items: [
      {
        id: 'p01',
        name: 'Califnco AquaPure Pro 8L RO+UV+UF+Copper',
        category: 'Purifiers',
        quantity: 5,
        price: 11499,
        image: 'purifier_ro_wall.jpg',
      },
    ],
    createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  },
];

const DEMO_CUSTOMERS = [
  {
    id: 'cust-demo-1',
    name: 'Karthik Subramanian',
    email: 'karthik.s@example.com',
    phone: '+919840123456',
    city: 'Chennai',
    role: 'customer',
    referralCode: 'KART4102',
    referralCredits: 200,
    createdAt: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
  },
];

const DEMO_DEALERS = [
  {
    id: 'dlr-1',
    name: 'Ramesh Iyer',
    businessName: 'Cauvery Aqua Distributors',
    email: 'ramesh@cauveryaqua.in',
    phone: '+919840556677',
    gstNumber: '33ABCDE1234F1Z5',
    city: 'Chennai',
    role: 'dealer',
    dealerStatus: 'pending',
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  },
  {
    id: 'dlr-2',
    name: 'Suresh Babu',
    businessName: 'Sri Murugan Water Agencies',
    email: 'orders@srimuruganwater.in',
    phone: '+919841223344',
    gstNumber: '33FGHIJ5678K1Z2',
    city: 'Coimbatore',
    role: 'dealer',
    dealerStatus: 'approved',
    createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
  },
];

const DEMO_BOOKINGS = [
  {
    id: 'srv-1',
    bookingId: 'SRV-8021',
    customerName: 'Divya Narayanan',
    phone: '+919789001122',
    productName: 'Califnco CrystaMax 10L Alkaline RO+UV',
    serviceType: 'Filter Change',
    preferredDate: '2026-12-27',
    timeSlot: '10:00 AM - 12:00 PM',
    address: '12 Adyar Main Rd, Chennai 600020',
    notes: 'Low flow rate in tank',
    status: 'Open',
    technician: '',
  },
];

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'customers', label: 'Customers', icon: UserCheck },
  { id: 'dealers', label: 'Dealers', icon: Users },
  { id: 'service', label: 'Service Desk', icon: Wrench },
  { id: 'catalog', label: 'Catalog (52+)', icon: Package },
  { id: 'notifications', label: 'Push Alerts', icon: Bell },
];

export default function App() {
  const [dark, setDark] = useState(true);
  const [tab, setTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [user, setUser] = useState(null);
  const [demoMode, setDemoMode] = useState(false);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [authError, setAuthError] = useState('');

  const [orders, setOrders] = useState(DEMO_ORDERS);
  const [customers, setCustomers] = useState(DEMO_CUSTOMERS);
  const [dealers, setDealers] = useState(DEMO_DEALERS);
  const [bookings, setBookings] = useState(DEMO_BOOKINGS);
  const [products, setProducts] = useState(seedProductsData);
  const [notifications, setNotifications] = useState([]);

  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState(null);
  const prevOrderCountRef = useRef(0);

  const showToast = (message, tone = 'info') => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  // Friendly Firebase Auth error mapper
  const formatAuthError = (err) => {
    const code = err?.code || '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid email or password.';
    }
    if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
    if (code === 'auth/too-many-requests') return 'Too many failed attempts. Try again shortly.';
    if (code === 'auth/network-request-failed') return 'Network error. Check your internet connection.';
    return err?.message || 'Unable to sign in.';
  };

  // Verify admin authorization:
  // 1) Optional frontend gate against VITE_ADMIN_EMAIL (if configured locally)
  // 2) Trusted Firestore check: users/<uid>.role === 'admin' (independently enforced by rules)
  const verifyAdminAccess = async (fbUser) => {
    const allowedEmail = (import.meta.env.VITE_ADMIN_EMAIL || '').trim().toLowerCase();
    if (allowedEmail && fbUser.email?.toLowerCase() !== allowedEmail) {
      await signOut(auth);
      setAuthError('Access denied: This account is not authorized for the Admin Panel.');
      return false;
    }
    try {
      const snap = await getDoc(doc(db, 'users', fbUser.uid));
      if (!snap.exists() || snap.data()?.role !== 'admin') {
        await signOut(auth);
        setAuthError('Access denied: Admin role is required in Firestore users/' + fbUser.uid + '.');
        return false;
      }
      return true;
    } catch (err) {
      await signOut(auth);
      setAuthError(
        err?.code === 'permission-denied'
          ? 'Permission denied verifying admin role. Confirm Firestore rules and users/<UID>.role = "admin".'
          : err?.message || 'Could not verify admin privileges.'
      );
      return false;
    }
  };

  // Firebase Auth listener (with strict admin role verification)
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        setUser(null);
        setAuthReady(true);
        return;
      }
      const ok = await verifyAdminAccess(u);
      setUser(ok ? u : null);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Real-time Firestore listeners (zero refresh!)
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user || demoMode) return;

    const toMs = (v) =>
      typeof v?.toMillis === 'function'
        ? v.toMillis()
        : typeof v?.seconds === 'number'
        ? v.seconds * 1000
        : new Date(v || 0).getTime() || 0;

    // Fetch without orderBy so documents without createdAt never vanish; sort client-side.
    const unsubOrders = onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
        if (prevOrderCountRef.current > 0 && list.length > prevOrderCountRef.current) {
          showToast(`New live order received: ${list[0].orderId || list[0].id}`, 'success');
        }
        prevOrderCountRef.current = list.length;
        setOrders(list);
      },
      (err) => console.error('Orders snapshot error:', err)
    );

    // Listen to both `dealers` collection and `users` where role == 'dealer'
    // so mirrored and legacy dealer records stay in sync without breaking existing views.
    let usersDealers = [];
    let mirrorDealers = [];
    const mergeDealers = () => {
      const map = new Map();
      for (const d of usersDealers) map.set(d.id, d);
      for (const d of mirrorDealers) map.set(d.id, { ...(map.get(d.id) || {}), ...d });
      setDealers(Array.from(map.values()));
    };

    const unsubCustomers = onSnapshot(
      query(collection(db, 'users'), where('role', '==', 'customer')),
      (snap) => {
        setCustomers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error('Customers snapshot error:', err)
    );

    const unsubDealersUsers = onSnapshot(
      query(collection(db, 'users'), where('role', '==', 'dealer')),
      (snap) => {
        usersDealers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        mergeDealers();
      },
      (err) => console.error('Users-dealers snapshot error:', err)
    );

    const unsubDealersMirror = onSnapshot(
      collection(db, 'dealers'),
      (snap) => {
        mirrorDealers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        mergeDealers();
      },
      (err) => console.error('Dealers snapshot error:', err)
    );

    const unsubBookings = onSnapshot(
      query(collection(db, 'serviceBookings'), orderBy('createdAt', 'desc')),
      (snap) => {
        setBookings(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error('Bookings snapshot error:', err)
    );

    const unsubProducts = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        if (!snap.empty) {
          setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      },
      (err) => console.error('Products snapshot error:', err)
    );

    const unsubNotifs = onSnapshot(
      query(collection(db, 'notifications'), orderBy('createdAt', 'desc')),
      (snap) => {
        setNotifications(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error('Notifications snapshot error:', err)
    );

    return () => {
      unsubOrders();
      unsubCustomers();
      unsubDealersUsers();
      unsubDealersMirror();
      unsubBookings();
      unsubProducts();
      unsubNotifs();
    };
  }, [user, demoMode]);

  const handleLogin = async (email, password) => {
    setAuthError('');
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const ok = await verifyAdminAccess(cred.user);
      if (ok) {
        setDemoMode(false);
      }
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const handleLogout = async () => {
    if (isFirebaseConfigured && auth && user) {
      await signOut(auth);
    }
    setUser(null);
    setDemoMode(false);
  };

  const handleUpdateOrderStatus = async (order, newStatus) => {
    if (demoMode || !isFirebaseConfigured || !db) {
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: newStatus } : o)));
      showToast(`Order ${order.orderId} updated to ${newStatus}`, 'success');
      return;
    }
    await updateDoc(doc(db, 'orders', order.id), {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });
    await addDoc(collection(db, 'notifications'), {
      userId: order.userId || 'all',
      title: `Order ${order.orderId || order.id} — ${newStatus}`,
      body: `Your Califnco Aqua order status is now ${newStatus}.`,
      read: false,
      createdAt: serverTimestamp(),
    });
    sendEmailNotification({
      toEmail: order.email,
      toName: order.customerName,
      subject: `Order ${order.orderId} is now ${newStatus}`,
      message: `Hi ${order.customerName}, your order ${order.orderId} status has been updated to ${newStatus}.`,
    });
    sendSmsNotification({
      phone: order.phone,
      message: `Califnco Aqua: Order ${order.orderId} is now ${newStatus}.`,
    });
    showToast(`Order ${order.orderId} → ${newStatus} (synced!)`, 'success');
  };

  const handleSetDealerStatus = async (dealer, status) => {
    if (demoMode || !isFirebaseConfigured || !db) {
      setDealers((prev) => prev.map((d) => (d.id === dealer.id ? { ...d, dealerStatus: status } : d)));
      showToast(`${dealer.businessName || dealer.name} marked ${status}`, 'success');
      return;
    }
    await updateDoc(doc(db, 'users', dealer.id), {
      dealerStatus: status,
      updatedAt: serverTimestamp(),
    });
    // Mirror approval status into `dealers/{uid}` for consistency
    await setDoc(
      doc(db, 'dealers', dealer.id),
      {
        uid: dealer.id,
        userId: dealer.id,
        name: dealer.name || '',
        email: dealer.email || '',
        phone: dealer.phone || '',
        businessName: dealer.businessName || '',
        gstNumber: dealer.gstNumber || '',
        city: dealer.city || '',
        dealerStatus: status,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await addDoc(collection(db, 'notifications'), {
      userId: dealer.id,
      title: status === 'approved' ? 'Dealer Account Approved!' : 'Dealer Application Update',
      body:
        status === 'approved'
          ? 'Wholesale pricing and bulk ordering are now unlocked in your app.'
          : 'Your dealer application was not approved. Contact Califnco support.',
      read: false,
      createdAt: serverTimestamp(),
    });
    sendEmailNotification({
      toEmail: dealer.email,
      toName: dealer.name,
      subject: `Califnco Dealer Account ${status.toUpperCase()}`,
      message: `Hi ${dealer.name}, your dealer account (${dealer.businessName}) is now ${status}.`,
    });
    sendSmsNotification({
      phone: dealer.phone,
      message: `Califnco Aqua: Your dealer account is ${status}.`,
    });
    showToast(`Dealer ${status} — live unlocked in app!`, 'success');
  };

  const handleUpdateBooking = async (booking, updates) => {
    if (demoMode || !isFirebaseConfigured || !db) {
      setBookings((prev) => prev.map((b) => (b.id === booking.id ? { ...b, ...updates } : b)));
      showToast(`Ticket ${booking.bookingId} updated`, 'success');
      return;
    }
    await updateDoc(doc(db, 'serviceBookings', booking.id), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    showToast(`Ticket ${booking.bookingId} synced`, 'success');
  };

  const handleSaveProduct = async (product) => {
    if (demoMode || !isFirebaseConfigured || !db) {
      setProducts((prev) => {
        const exists = prev.some((p) => p.id === product.id);
        return exists ? prev.map((p) => (p.id === product.id ? product : p)) : [product, ...prev];
      });
      showToast(`Saved ${product.name}`, 'success');
      return;
    }
    await setDoc(doc(db, 'products', product.id), {
      ...product,
      active: true,
      updatedAt: serverTimestamp(),
    });
    showToast(`Synced ${product.name} to Firestore`, 'success');
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Delete this product from catalog?')) return;
    if (demoMode || !isFirebaseConfigured || !db) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showToast('Product deleted', 'info');
      return;
    }
    await deleteDoc(doc(db, 'products', id));
    showToast('Product removed from Firestore', 'info');
  };

  const handleSeedCatalog = async () => {
    if (demoMode || !isFirebaseConfigured || !db) {
      setProducts(seedProductsData);
      showToast('Loaded 52 products in preview mode', 'info');
      return;
    }
    setSeeding(true);
    try {
      for (const p of seedProductsData) {
        await setDoc(doc(db, 'products', p.id), {
          ...p,
          image: p.image.replace(/\.png$/i, '.jpg'),
          active: true,
          updatedAt: serverTimestamp(),
        });
      }
      showToast(`Seeded all ${seedProductsData.length} products into Firestore!`, 'success');
    } catch (err) {
      showToast(`Seed failed: ${err.message}`, 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleBroadcast = async ({ title, body }) => {
    if (demoMode || !isFirebaseConfigured || !db) {
      setNotifications((prev) => [
        { id: `n_${Date.now()}`, userId: 'all', title, body, createdAt: new Date().toISOString() },
        ...prev,
      ]);
      showToast('Broadcast logged (preview mode)', 'success');
      return;
    }
    await addDoc(collection(db, 'notifications'), {
      userId: 'all',
      title,
      body,
      read: false,
      createdAt: serverTimestamp(),
    });
    showToast('Broadcast push alert sent to Firestore!', 'success');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-sky-400 font-bold text-sm">
        Connecting to Firebase...
      </div>
    );
  }

  if (!user && !demoMode) {
    return (
      <LoginPage
        onLogin={handleLogin}
        onDemoEnter={() => setDemoMode(true)}
        isFirebaseConfigured={isFirebaseConfigured}
        error={authError}
      />
    );
  }

  const pendingDealersCount = dealers.filter((d) => d.dealerStatus === 'pending').length;
  const openTicketsCount = bookings.filter((b) => String(b.status).toLowerCase() !== 'resolved').length;
  const isLive = isFirebaseConfigured && user && !demoMode;

  return (
    <div className="min-h-screen flex bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Live Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-5 py-3 rounded-2xl shadow-2xl border text-xs font-bold flex items-center gap-2 ${
            toast.tone === 'error'
              ? 'bg-rose-600 text-white border-rose-400'
              : toast.tone === 'success'
              ? 'bg-emerald-600 text-white border-emerald-400'
              : 'bg-sky-600 text-white border-sky-400'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
          {toast.message}
        </div>
      )}

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-68 lg:w-72 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 flex flex-col justify-between p-5 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="flex items-center justify-between mb-8 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-sky-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-sky-500/30">
                <Droplets className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="font-black text-lg leading-none tracking-tight">Califnco Aqua</h1>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-500 mt-1 block">
                  Admin Console
                </span>
              </div>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1.5">
            {NAV.map((item) => {
              const Icon = item.icon;
              const badge =
                item.id === 'dealers' && pendingDealersCount > 0
                  ? pendingDealersCount
                  : item.id === 'service' && openTicketsCount > 0
                  ? openTicketsCount
                  : null;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition ${
                    tab === item.id
                      ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/25'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {badge !== null && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${tab === item.id ? 'bg-white/25 text-white' : 'bg-rose-500 text-white'}`}>
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setDark(!dark)}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs font-bold flex items-center justify-center gap-2"
          >
            {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            {dark ? 'Light Theme' : 'Dark Theme'}
          </button>
          <button
            onClick={handleLogout}
            className="w-full py-2.5 px-4 rounded-xl text-rose-500 hover:bg-rose-500/10 text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-4 h-4" />
            {demoMode ? 'Exit Preview' : 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 space-y-6 overflow-y-auto">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight capitalize">
                {NAV.find((n) => n.id === tab)?.label}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Califnco Water Purifier Commerce · Real-Time Mobile ↔ Firestore Sync
              </p>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[11px] font-bold border ${
              isLive
                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-500 border-amber-500/30'
            }`}
          >
            {isLive ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {isLive ? 'LIVE FIRESTORE' : 'DEMO PREVIEW'}
          </div>
        </header>

        {tab === 'dashboard' && (
          <DashboardPage
            orders={orders}
            dealers={dealers}
            bookings={bookings}
            products={products}
            onNavigate={setTab}
          />
        )}
        {tab === 'orders' && (
          <OrdersPage orders={orders} onUpdateOrderStatus={handleUpdateOrderStatus} />
        )}
        {tab === 'customers' && (
          <CustomersPage customers={customers} orders={orders} />
        )}
        {tab === 'dealers' && (
          <DealersPage dealers={dealers} onSetDealerStatus={handleSetDealerStatus} />
        )}
        {tab === 'service' && (
          <ServiceDeskPage bookings={bookings} onUpdateBooking={handleUpdateBooking} />
        )}
        {tab === 'catalog' && (
          <CatalogPage
            products={products}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onSeedCatalog={handleSeedCatalog}
            seeding={seeding}
          />
        )}
        {tab === 'notifications' && (
          <NotificationsPage notifications={notifications} onBroadcast={handleBroadcast} />
        )}
      </main>
    </div>
  );
}

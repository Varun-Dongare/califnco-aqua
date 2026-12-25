import React, { createContext, useContext, useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../services/firebase';
import localCatalog from '../data/products-catalog.json';

const ProductContext = createContext();

export function ProductProvider({ children }) {
  const [products, setProducts] = useState(localCatalog);
  const [syncedFromCloud, setSyncedFromCloud] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;
    const unsub = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        if (!snap.empty) {
          const live = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((p) => p.active !== false);
          if (live.length > 0) {
            setProducts(live);
            setSyncedFromCloud(true);
          }
        }
      },
      (err) => console.warn('Products sync fallback to local catalog:', err?.message)
    );
    return unsub;
  }, []);

  return (
    <ProductContext.Provider value={{ products, syncedFromCloud }}>
      {children}
    </ProductContext.Provider>
  );
}

export function useProducts() {
  return useContext(ProductContext);
}

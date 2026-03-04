import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { doc, onSnapshot, setDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../lib/firebase";

const BrandContext = createContext(null);

const DEFAULTS = {
  logoUrl: "",
  primaryColor: "#885d2f",
  secondaryColor: "#4b311b",
  storeName: "LeatherCraft"
};

export function BrandProvider({ children }) {
  const [brand, setBrand] = useState(DEFAULTS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "brand"), (snap) => {
      if (snap.exists()) {
        setBrand({ ...DEFAULTS, ...snap.data() });
      }
    });
    return unsub;
  }, []);

  // Apply CSS vars whenever brand changes
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--color-primary", brand.primaryColor);
    root.style.setProperty("--color-secondary", brand.secondaryColor);
  }, [brand.primaryColor, brand.secondaryColor]);

  async function updateBrand(updates) {
    setSaving(true);
    try {
      await setDoc(doc(db, "settings", "brand"), {
        ...brand,
        ...updates,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } finally {
      setSaving(false);
    }
  }

  async function uploadLogo(file) {
    setSaving(true);
    try {
      const storageRef = ref(storage, "brand/logo");
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      await updateBrand({ logoUrl: url });
      return url;
    } finally {
      setSaving(false);
    }
  }

  const value = useMemo(() => ({
    ...brand,
    saving,
    updateBrand,
    uploadLogo
  }), [brand, saving]);

  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>;
}

export function useBrand() {
  const ctx = useContext(BrandContext);
  if (!ctx) throw new Error("useBrand must be used within BrandProvider");
  return ctx;
}

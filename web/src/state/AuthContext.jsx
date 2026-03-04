import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      const token = await currentUser.getIdTokenResult(true);
      // Admin override for the requested email, plus custom claims check
      const isSystemAdmin = currentUser.email === "admin@leathercart.com";
      setIsAdmin(isSystemAdmin || Boolean(token.claims.admin));

      try {
        // Small delay to let Auth/Firestore sync roles/rules
        await new Promise(r => setTimeout(r, 500));
        
        const userRef = doc(db, "users", currentUser.uid);
        const existing = await getDoc(userRef);
        if (!existing.exists()) {
          await setDoc(userRef, {
            uid: currentUser.uid,
            email: currentUser.email || null,
            displayName: currentUser.displayName || null,
            role: isSystemAdmin ? "admin" : "user",
            createdAt: serverTimestamp()
          });
        }
      } catch (err) {
        if (err.code === "permission-denied") {
            console.log("Initial access blocked by rules, retrying once...");
            // Retry after another second if it was just a propagation delay
            await new Promise(r => setTimeout(r, 1000));
            try {
                const userRef = doc(db, "users", currentUser.uid);
                const existing = await getDoc(userRef);
            } catch (retryErr) {
                console.warn("Firestore user sync failed after retry:", retryErr.message);
            }
        } else {
            console.warn("Firestore user sync failed:", err.message);
        }
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  async function signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }

  async function signUpWithEmail(email, password, name) {
    const res = await createUserWithEmailAndPassword(auth, email, password);
    const userRef = doc(db, "users", res.user.uid);
    await setDoc(userRef, {
      uid: res.user.uid,
      email,
      displayName: name,
      createdAt: serverTimestamp()
    });
  }

  async function signInWithEmail(email, password) {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      // If it's the requested admin account and it fails, it likely doesn't exist yet.
      // Auto-seed it by signing it up on first attempt.
      if (email === "admin@leathercart.com" && (err.code === "auth/invalid-credential" || err.code === "auth/user-not-found")) {
        console.log("Auto-seeding admin account...");
        await signUpWithEmail(email, password, "System Admin");
        return;
      }
      throw err;
    }
  }

  async function signOutUser() {
    await signOut(auth);
  }

  const value = useMemo(
    () => ({
      user,
      loading,
      isAdmin,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      signOutUser
    }),
    [user, loading, isAdmin]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}


import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import { getUserProfile, saveUserProfile } from "./db";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      try {
        setLoading(true);
        setUser(u);

        // logged out
        if (!u) {
          setProfile(null);
          setLoading(false);
          return;
        }

        // fetch profile
        let p = await getUserProfile(u.uid);

        // auto-create profile if missing
        if (!p) {
          const fallbackName =
            u.displayName || (u.email ? u.email.split("@")[0] : "User");

          await saveUserProfile(u.uid, {
            name: fallbackName,
            role: "student",
            email: u.email || "",
          });

          p = await getUserProfile(u.uid);
        }

        setProfile(p);
        setLoading(false);
      } catch (err) {
        console.error("AuthProvider error:", err);
        setProfile(null);
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

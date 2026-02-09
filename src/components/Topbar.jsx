import { useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";

import { auth } from "../lib/firebase";
import { useAuth } from "../lib/authContext.jsx";
import { releaseGlobalSeat } from "../lib/seats";

export default function Topbar({ title }) {
  const [now, setNow] = useState(new Date());
  const nav = useNavigate();
  const { user, profile } = useAuth();

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  async function handleLogout() {
    try {
      // release seat first (best-effort)
      if (user?.uid) {
        await releaseGlobalSeat({
          uid: user.uid,
          role: profile?.role || "student",
        });
      }

      await signOut(auth);
      nav("/login", { replace: true });
    } catch (e) {
      console.error(e);
      alert("Logout failed. Try again.");
    }
  }

  return (
    <div className="flex items-center justify-between border-b bg-white px-4 py-3">
      <div>
        <div className="text-lg font-semibold text-slate-900">
          {title || "ProctorAI"}
        </div>
        <div className="text-sm text-slate-500">
          {now.toLocaleDateString()} • {now.toLocaleTimeString()}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="text-sm text-slate-600">
          Signed in as{" "}
          <span className="font-semibold text-slate-900">
            {profile?.name || user?.email || "—"}
          </span>
        </div>

        <button
          onClick={handleLogout}
          className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Logout
        </button>
      </div>
    </div>
  );
}

import { useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from "firebase/auth";
import { useNavigate } from "react-router-dom";

import { auth } from "../../lib/firebase";
import { saveUserProfile, getUserProfile } from "../../lib/db";
import { useAuth } from "../../lib/authContext.jsx";
import { claimGlobalSeat } from "../../lib/seats";

export default function Login() {
  const nav = useNavigate();
  const { loading, user, profile } = useAuth();

  const [role, setRole] = useState("student"); // student | admin
  const [mode, setMode] = useState("login");   // login | signup

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (!loading && user) {
    if (profile?.role === "admin") nav("/admin", { replace: true });
    else nav("/student", { replace: true });
  }

  async function denyAndLogout(msg) {
    await signOut(auth);
    throw new Error(msg);
  }

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);

    try {
      if (!email || !password) throw new Error("Fill all fields");

      if (mode === "signup") {
        if (!name) throw new Error("Enter name");

        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });

        await saveUserProfile(cred.user.uid, {
          name,
          role,
          email,
        });

        await claimGlobalSeat({
          uid: cred.user.uid,
          name,
          role,
        });

        nav(role === "admin" ? "/admin" : "/student");
      } else {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const p = await getUserProfile(cred.user.uid);
        const realRole = p?.role || "student";

        await claimGlobalSeat({
          uid: cred.user.uid,
          name: p?.name || cred.user.email,
          role: realRole,
        });

        nav(realRole === "admin" ? "/admin" : "/student");
      }
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-md space-y-4">

        {/* Portal toggle */}
        <div className="flex justify-center gap-4">
          <button
            onClick={() => setRole("student")}
            className={`px-4 py-2 rounded-lg font-semibold ${
              role === "student"
                ? "bg-indigo-600 text-white"
                : "bg-slate-100"
            }`}
          >
            Student
          </button>
          <button
            onClick={() => setRole("admin")}
            className={`px-4 py-2 rounded-lg font-semibold ${
              role === "admin"
                ? "bg-indigo-600 text-white"
                : "bg-slate-100"
            }`}
          >
            Admin
          </button>
        </div>

        <div className="text-center">
          <div className="text-xl font-bold text-slate-900">
            ProctorAI Login
          </div>
          <div className="text-sm text-slate-500">
            {mode === "login"
              ? "Enter your credentials"
              : "Create new account"}
          </div>
        </div>

        {err && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {err}
          </div>
        )}

        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <input
              className="w-full border px-3 py-2 rounded"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}

          <input
            className="w-full border px-3 py-2 rounded"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            className="w-full border px-3 py-2 rounded"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button
            disabled={busy}
            className="w-full bg-indigo-600 text-white py-2 rounded font-semibold"
          >
            {busy
              ? "Please wait..."
              : mode === "login"
              ? "Login"
              : "Create Account"}
          </button>
        </form>

        <div className="text-center text-sm text-slate-600">
          {mode === "login" ? (
            <>
              Don’t have an account?{" "}
              <button
                onClick={() => setMode("signup")}
                className="text-indigo-600 font-semibold"
              >
                Create account
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                onClick={() => setMode("login")}
                className="text-indigo-600 font-semibold"
              >
                Login
              </button>
            </>
          )}
        </div>

        <div className="text-xs text-center text-slate-500">
          Demo limit: max 5 students and 2 admins logged in at a time.
        </div>
      </div>
    </div>
  );
}

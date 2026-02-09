import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "../lib/authContext.jsx";

import Login from "./pages/Login";
import StudentDashboard from "./pages/StudentDashboard";
import Instructions from "./pages/Instructions";
import Exam from "./pages/Exam";
import AdminDashboard from "./pages/AdminDashboard";
import AdminLogs from "./pages/AdminLogs";
import NotFound from "./pages/NotFound";

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-3xl mx-auto rounded-2xl bg-white p-6 shadow-md">
        Loading...
      </div>
    </div>
  );
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Public */}
        <Route path="/login" element={<Login />} />

        {/* Student (Protected) */}
        <Route
          path="/student"
          element={
            <RequireAuth>
              <StudentDashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/student/instructions"
          element={
            <RequireAuth>
              <Instructions />
            </RequireAuth>
          }
        />
        <Route
          path="/student/exam"
          element={
            <RequireAuth>
              <Exam />
            </RequireAuth>
          }
        />

        {/* Admin (Protected) */}
        <Route
          path="/admin"
          element={
            <RequireAuth>
              <AdminDashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/logs"
          element={
            <RequireAuth>
              <AdminLogs />
            </RequireAuth>
          }
        />

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

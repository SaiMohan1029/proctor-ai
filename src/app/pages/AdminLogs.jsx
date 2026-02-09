import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../../lib/firebase";

export default function AdminLogs() {
  const [rows, setRows] = useState([]);

  useEffect(() => {
    const q = query(collection(db, "violations"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setRows(data);
    });
    return () => unsub();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Proctor Logs (Live)</h2>
          <Link className="text-indigo-600 font-semibold" to="/admin">
            Back
          </Link>
        </div>

        <div className="mt-6 rounded-2xl bg-white p-5 shadow-md overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 font-semibold">Student</th>
                <th className="px-3 py-2 font-semibold">Exam</th>
                <th className="px-3 py-2 font-semibold">Violation</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr className="border-t">
                  <td className="px-3 py-3 text-slate-500" colSpan={3}>
                    No logs yet. Start an exam and switch tabs to generate logs.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="px-3 py-2">{r.name}</td>
                    <td className="px-3 py-2">{r.examId}</td>
                    <td className="px-3 py-2">{r.type}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

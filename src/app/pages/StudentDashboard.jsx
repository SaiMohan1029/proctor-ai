import Topbar from "../../components/Topbar";
import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";

import { db } from "../../lib/firebase";
import { useAuth } from "../../lib/authContext.jsx";
import { EXAM_LIST } from "../../data/exams";
import { heartbeatGlobalSeat } from "../../lib/seats";

function pct(score, total) {
  if (!total) return 0;
  return Math.round((score / total) * 100);
}

export default function StudentDashboard() {
  const { user, profile, loading } = useAuth();
  const [latestByExam, setLatestByExam] = useState({});

  // Heartbeat for seat
  useEffect(() => {
    if (!user?.uid) return;
    const t = setInterval(() => {
      heartbeatGlobalSeat({ uid: user.uid }).catch(() => {});
    }, 25000);
    return () => clearInterval(t);
  }, [user]);

  // Listen attempts
  useEffect(() => {
    if (!user?.uid) return;

    const qy = query(
      collection(db, "attempts"),
      where("uid", "==", user.uid),
      orderBy("submittedAt", "desc"),
      limit(50)
    );

    const unsub = onSnapshot(qy, (snap) => {
      const map = {};
      snap.docs.forEach((d) => {
        const a = d.data();
        if (!map[a.examId]) map[a.examId] = a; // keep latest per exam
      });
      setLatestByExam(map);
    });

    return () => unsub();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-4xl mx-auto rounded-2xl bg-white p-6 shadow-md">
          Loading student dashboard...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-4xl mx-auto rounded-2xl bg-white p-6 shadow-md">
          Please login again.
          <div className="mt-3">
            <Link className="text-indigo-600 font-semibold" to="/login">
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Topbar title="Student Dashboard" />

      <div className="p-6">
        <div className="max-w-6xl mx-auto space-y-4">
          <div className="rounded-2xl bg-white p-5 shadow-md">
            <div className="text-lg font-semibold text-slate-900">Welcome</div>
            <div className="text-sm text-slate-600 mt-1">
              Student: <b>{profile?.name || user?.email || "—"}</b>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {EXAM_LIST.map((e) => {
              const last = latestByExam[e.id];
              const completed = !!last;
              const percentage = completed ? pct(last.score, last.total) : 0;
              const isPass = completed ? percentage >= 60 : false;

              return (
                <div key={e.id} className="rounded-2xl bg-white p-5 shadow-md">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-base font-semibold text-slate-900">
                        {e.title}
                      </div>
                      <div className="text-sm text-slate-500 mt-1">
                        {e.totalQuestions} Questions • {e.durationMinutes} mins •{" "}
                        {e.totalMarks} marks
                      </div>
                    </div>

                    {completed && (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                        Completed
                      </span>
                    )}
                  </div>

                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                    {completed ? (
                      <>
                        Score:{" "}
                        <b>
                          {last.score}/{last.total} ({percentage}%)
                        </b>
                        <br />
                        Result:{" "}
                        <b className={isPass ? "text-emerald-700" : "text-red-600"}>
                          {isPass ? "PASS" : "FAIL"}
                        </b>
                        <br />
                        Violations:{" "}
                        <b className="text-red-600">{last.violations ?? 0}</b>
                      </>
                    ) : (
                      <span className="text-slate-500">No attempts yet</span>
                    )}
                  </div>

                  <div className="mt-4 flex justify-end">
                    <Link
                      to={`/student/instructions?examId=${e.id}`}
                      className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                      {completed ? "Reattempt" : "Start"}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-xs text-slate-500">
            Note: Pass/Fail is based on 60% threshold (demo setting).
          </div>
        </div>
      </div>
    </div>
  );
}

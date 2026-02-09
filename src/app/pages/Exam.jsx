import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import Topbar from "../../components/Topbar";
import ProctorCam from "../../components/ProctorCam";

import { useAuth } from "../../lib/authContext.jsx";
import { markAttendance, logViolation, saveAttempt } from "../../lib/logs";
import { startTabSwitchMonitor } from "../../lib/proctor";
import { EXAMS } from "../../data/exams";

import { db } from "../../lib/firebase";
import { doc, setDoc, deleteDoc, serverTimestamp } from "firebase/firestore";

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function messageForType(type) {
  switch (type) {
    case "NO_FACE":
      return "Face not detected. Please face the camera continuously.";
    case "MULTIPLE_FACES":
      return "Multiple faces detected. Only one person must be visible.";
    case "HEAD_TURNED":
      return "Head turned away. Please look at the screen.";
    case "LOOKING_DOWN":
      return "Looking down detected. Keep eyes on the screen.";
    case "MOTION":
      return "Excessive movement detected. Please sit still.";
    case "TAB_SWITCH":
      return "Tab switching detected. Stay on the exam window.";
    case "WINDOW_BLUR":
      return "Exam window lost focus. Please return to the exam.";
    default:
      return `Suspicious activity: ${type}`;
  }
}

export default function Exam() {
  const { user, profile } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();

  const examId = new URLSearchParams(loc.search).get("examId") || "DS_MIDTERM_01";
  const exam = EXAMS[examId];

  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [warn, setWarn] = useState("");
  const [violations, setViolations] = useState(0);

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const startedRef = useRef(false);
  const warnCooldownRef = useRef(0);

  // Timer
  const [timeLeft, setTimeLeft] = useState(exam?.durationMinutes ? exam.durationMinutes * 60 : 0);

  const totalQ = exam?.questions?.length || 0;

  const score = useMemo(() => {
    if (!exam) return 0;
    let s = 0;
    for (const q of exam.questions) {
      if (answers[q.id] === q.answerIndex) s += 1;
    }
    return s;
  }, [answers, exam]);

  const percent = totalQ ? Math.round((score / totalQ) * 100) : 0;
  const pass = percent >= (exam?.passPercent ?? 60);

  function showWarning(text) {
    const now = Date.now();
    if (now - warnCooldownRef.current < 1200) return;
    warnCooldownRef.current = now;

    setWarn(text);
    setTimeout(() => setWarn(""), 3000);
  }

  function bumpViolation(type) {
    setViolations((v) => v + 1);
    showWarning(messageForType(type));
  }

  // Attendance once
  useEffect(() => {
    if (!user?.uid || !profile?.name || !exam) return;
    if (startedRef.current) return;
    startedRef.current = true;

    markAttendance({ uid: user.uid, name: profile.name, examId }).catch(() => {});
  }, [user, profile, examId, exam]);

  // ✅ LIVE SESSION HEARTBEAT (THIS IS THE KEY)
  useEffect(() => {
    if (!user?.uid || !profile?.name || !exam) return;
    if (submitted) return;

    const ref = doc(db, "activeSessions", user.uid);

    let stopped = false;

    async function ping() {
      try {
        await setDoc(
          ref,
          {
            uid: user.uid,
            name: profile.name,
            examId,
            lastPing: serverTimestamp(),
            violations, // optional snapshot for admin
          },
          { merge: true }
        );
      } catch {
        // ignore for demo
      }
    }

    // first ping immediately
    ping();

    const t = setInterval(() => {
      if (!stopped) ping();
    }, 3000);

    // best effort cleanup on tab close
    const onBeforeUnload = () => {
      // can't await here; best-effort
      deleteDoc(ref).catch(() => {});
    };
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      stopped = true;
      clearInterval(t);
      window.removeEventListener("beforeunload", onBeforeUnload);
      // cleanup when leaving exam page
      deleteDoc(ref).catch(() => {});
    };
  }, [user, profile, examId, exam, submitted, violations]);

  // Timer loop
  useEffect(() => {
    if (!exam) return;
    setTimeLeft(exam.durationMinutes * 60);

    const t = setInterval(() => {
      setTimeLeft((v) => {
        if (submitted) return v;
        if (v <= 1) {
          setTimeout(() => submitExam("TIME_UP"), 0);
          return 0;
        }
        return v - 1;
      });
    }, 1000);

    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examId]);

  // Tab switch monitor
  useEffect(() => {
    if (!user?.uid || !profile?.name || submitted) return;

    const stop = startTabSwitchMonitor(async (type) => {
      bumpViolation(type);
      try {
        await logViolation({ uid: user.uid, name: profile.name, examId, type });
      } catch {}
    });

    return () => stop();
  }, [user, profile, examId, submitted]);

  // Proctor events
  async function handleProctorEvent(e) {
    if (!user?.uid || !profile?.name || submitted) return;

    if (e.type === "PROCTOR_ERROR") {
      showWarning("Camera/AI error. Refresh and allow camera permission.");
      return;
    }

    bumpViolation(e.type);

    try {
      await logViolation({ uid: user.uid, name: profile.name, examId, type: e.type });
    } catch {}
  }

  function setAnswer(qid, index) {
    if (submitted || submitting) return;
    setAnswers((prev) => ({ ...prev, [qid]: index }));
  }

  async function submitExam(reason = "MANUAL") {
    if (!exam || !user?.uid || !profile?.name) return;
    if (submitted || submitting) return;

    setSubmitting(true);

    try {
      await saveAttempt({
        uid: user.uid,
        name: profile.name,
        examId,
        score,
        total: totalQ,
        violations,
        submitReason: reason,
      });
    } catch {}

    setSubmitted(true);
    setSubmitting(false);

    // ✅ stop live session immediately (best effort)
    deleteDoc(doc(db, "activeSessions", user.uid)).catch(() => {});
  }

  if (!exam) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-xl mx-auto bg-white p-6 rounded-xl shadow">
          Invalid exam.
          <Link to="/student" className="block mt-3 text-indigo-600">
            Back
          </Link>
        </div>
      </div>
    );
  }

  // Final screen
  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Topbar title={exam.title} />

        <div className="p-6 max-w-3xl mx-auto">
          <div className="bg-white rounded-2xl shadow p-6 space-y-4">
            <div className="text-xl font-bold text-slate-900">
              ✅ Exam Submitted Successfully
            </div>

            <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              <div>
                Student: <b>{profile?.name}</b>
              </div>
              <div>
                Exam ID: <b>{examId}</b>
              </div>
              <div>
                Score: <b>{score}</b> / <b>{totalQ}</b> ({percent}%)
              </div>
              <div>
                Violations: <b className="text-red-600">{violations}</b>
              </div>
              <div>
                Result:{" "}
                <b className={pass ? "text-emerald-600" : "text-red-600"}>
                  {pass ? "PASS" : "FAIL"}
                </b>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => nav("/student", { replace: true })}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Go to Dashboard
              </button>
            </div>

            <div className="text-xs text-slate-500">
              Note: Live monitoring works only while exam is running.
            </div>
          </div>
        </div>
      </div>
    );
  }

  const q = exam.questions[idx];
  const selected = answers[q.id];

  return (
    <div className="min-h-screen bg-slate-50">
      <Topbar title={exam.title} />

      <div className="p-6 max-w-6xl mx-auto grid gap-5 lg:grid-cols-3">
        {/* LEFT */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl shadow">
          <div className="flex justify-between items-center">
            <div className="text-sm text-slate-500">
              Question {idx + 1} / {totalQ}
            </div>

            <div className="text-sm font-semibold text-red-600">
              Time Left: {formatTime(timeLeft)}
            </div>
          </div>

          {warn && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              ⚠️ {warn}
            </div>
          )}

          <div className="mt-4">
            <div className="font-semibold text-slate-900">{q.text}</div>

            <div className="mt-3 space-y-2 text-sm">
              {q.options.map((opt, i) => (
                <label
                  key={i}
                  className="flex gap-2 border rounded-lg px-3 py-2 cursor-pointer hover:bg-slate-50"
                >
                  <input
                    type="radio"
                    name={q.id}
                    checked={selected === i}
                    onChange={() => setAnswer(q.id, i)}
                    disabled={submitting}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>

            <div className="mt-4 flex justify-between">
              <button
                disabled={idx === 0 || submitting}
                onClick={() => setIdx((v) => Math.max(0, v - 1))}
                className="px-3 py-2 rounded-lg bg-slate-100 text-sm font-semibold text-slate-700 disabled:opacity-50"
              >
                Previous
              </button>

              <button
                disabled={idx === totalQ - 1 || submitting}
                onClick={() => setIdx((v) => Math.min(totalQ - 1, v + 1))}
                className="px-3 py-2 rounded-lg bg-slate-100 text-sm font-semibold text-slate-700 disabled:opacity-50"
              >
                Next
              </button>
            </div>

            <div className="mt-4 flex justify-between items-center">
              <div className="text-sm text-slate-700">
                Live Score: <b>{score}</b> / <b>{totalQ}</b>
              </div>

              <button
                onClick={() => submitExam("MANUAL")}
                disabled={submitting}
                className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit Exam"}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT */}
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl shadow">
            <div className="font-semibold text-slate-900">Proctoring</div>
            <div className="text-sm mt-2 text-slate-700">
              Student: <b>{profile?.name}</b>
              <br />
              Exam ID: <b>{examId}</b>
              <br />
              Violations: <b className="text-red-600">{violations}</b>
            </div>
            <div className="text-xs text-slate-500 mt-2">
              Rules: No tab switch • Face visible • Single person • Look at screen
            </div>
          </div>

          <ProctorCam onEvent={handleProctorEvent} active={!submitted && !submitting} />

          <div className="bg-white p-4 rounded-2xl shadow">
            <div className="font-semibold text-sm text-slate-900">Navigator</div>
            <div className="grid grid-cols-6 gap-2 mt-2">
              {exam.questions.map((qq, i) => {
                const answered = answers[qq.id] !== undefined;
                const isCurrent = i === idx;

                return (
                  <button
                    key={qq.id}
                    onClick={() => setIdx(i)}
                    disabled={submitting}
                    className={`py-2 text-xs rounded-lg font-semibold disabled:opacity-50 ${
                      isCurrent
                        ? "bg-indigo-600 text-white"
                        : answered
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              Green = answered • Blue = current
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow">
            <Link to="/student" className="text-indigo-600 font-semibold text-sm">
              Exit Exam
            </Link>
            <div className="text-xs text-slate-500 mt-1">
              Exit will stop monitoring. Submitting is recommended.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

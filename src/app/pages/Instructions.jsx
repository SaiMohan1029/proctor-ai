import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState, useRef } from "react";
import { EXAMS } from "../../data/exams";

export default function Instructions() {
  const nav = useNavigate();
  const loc = useLocation();
  const examId = new URLSearchParams(loc.search).get("examId") || "DS_MIDTERM_01";
  const exam = EXAMS[examId];

  const [cameraOn, setCameraOn] = useState(false);
  const [consent, setConsent] = useState(false);
  const videoRef = useRef(null);

  async function enableCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch {
      alert("Camera access denied");
    }
  }

  function stopCamera() {
    const stream = videoRef.current?.srcObject;
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
  }

  function startExam() {
    if (!cameraOn) return alert("Enable camera to start exam");
    if (!consent) return alert("Accept consent to continue");

    stopCamera();
    nav(`/student/exam?examId=${examId}`);
  }

  if (!exam) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-3xl mx-auto rounded-2xl bg-white p-6 shadow-md">
          <div className="font-semibold text-slate-900">Invalid exam</div>
          <Link className="text-indigo-600 font-semibold" to="/student">Back</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-5xl mx-auto space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{exam.title}</h2>
          <p className="text-sm text-slate-500">
            Duration: {exam.durationMinutes} minutes • Total Marks: {exam.totalMarks} • Questions:{" "}
            {exam.questions.length}
          </p>
        </div>

        <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
          <div className="font-semibold text-red-700">Important: Proctoring Enabled</div>
          <div className="text-sm text-red-700 mt-1">
            AI-assisted proctoring is enabled. Violations (no face, multiple faces, head turn, tab switch) will be logged.
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-md">
          <div className="text-lg font-semibold text-slate-900">Exam Rules & Guidelines</div>
          <ol className="mt-3 list-decimal pl-5 text-sm text-slate-700 space-y-2">
            <li>Ensure your face is visible to the camera.</li>
            <li>Do not switch tabs or leave the exam window.</li>
            <li>Only one person should be visible.</li>
            <li>Stable internet is required.</li>
          </ol>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-slate-900">Camera Permission Required</div>
              <div className="text-sm text-slate-500 mt-1">You must grant camera access.</div>
            </div>

            <button
              onClick={enableCamera}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              {cameraOn ? "Camera Enabled" : "Enable Camera"}
            </button>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border bg-slate-50 p-3">
              <div className="text-sm font-semibold text-slate-900">Live Preview</div>
              <video ref={videoRef} autoPlay playsInline className="mt-2 w-full rounded-lg bg-black" />
            </div>

            <div className="rounded-xl border bg-slate-50 p-3">
              <div className="text-sm font-semibold text-slate-900">Consent</div>
              <label className="mt-2 flex items-start gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span>
                  I agree to AI monitoring during the exam and understand that violations may be recorded.
                </span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-between">
          <Link
            to="/student"
            onClick={stopCamera}
            className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700"
          >
            Back
          </Link>

          <button
            onClick={startExam}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Start Exam
          </button>
        </div>
      </div>
    </div>
  );
}

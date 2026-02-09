import { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";

export default function ProctorCam({ onEvent, active = true }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const loopRef = useRef(null);

  const [status, setStatus] = useState("loading models...");

  const noFaceRef = useRef(0);
  const multiRef = useRef(0);
  const headRef = useRef(0);

  const lastEmitRef = useRef(0);

  useEffect(() => {
    if (!active) return;

    let mounted = true;

    function emit(type) {
      const now = Date.now();
      if (now - lastEmitRef.current < 5000) return; // 5s cooldown
      lastEmitRef.current = now;
      onEvent?.({ type });
    }

    async function init() {
      try {
        setStatus("loading models...");
        await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
        await faceapi.nets.faceLandmark68Net.loadFromUri("/models");

        setStatus("starting camera...");
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        streamRef.current = stream;
        videoRef.current.srcObject = stream;

        setStatus("monitoring...");
        startLoop(emit);
      } catch (e) {
        setStatus("error");
        onEvent?.({ type: "PROCTOR_ERROR" });
      }
    }

    function startLoop(emitFn) {
      const opts = new faceapi.TinyFaceDetectorOptions({
        inputSize: 160,
        scoreThreshold: 0.6,
      });

      loopRef.current = setInterval(async () => {
        if (!videoRef.current) return;

        const res = await faceapi
          .detectAllFaces(videoRef.current, opts)
          .withFaceLandmarks();

        // NO FACE
        if (!res || res.length === 0) {
          noFaceRef.current++;
          if (noFaceRef.current >= 2) emitFn("NO_FACE");
          return;
        } else noFaceRef.current = 0;

        // MULTIPLE
        if (res.length > 1) {
          multiRef.current++;
          if (multiRef.current >= 2) emitFn("MULTIPLE_FACES");
          return;
        } else multiRef.current = 0;

        // HEAD TURN
        const lm = res[0].landmarks;
        const nose = lm.getNose()[3];
        const jaw = lm.getJawOutline();
        const ratio =
          dist(nose, jaw[2]) / dist(nose, jaw[14]);

        if (ratio > 1.4 || ratio < 0.7) {
          headRef.current++;
          if (headRef.current >= 2) emitFn("HEAD_TURNED");
        } else headRef.current = 0;

      }, 2500); // every 2.5 seconds
    }

    init();

    return () => {
      mounted = false;
      clearInterval(loopRef.current);
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, [active]);

  return (
    <div className="bg-white p-4 rounded-2xl shadow">
      <div className="text-sm text-slate-600">Proctor Camera</div>
      <div className="text-xs text-slate-500">Status: {status}</div>

      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="mt-2 w-full rounded-xl bg-black"
      />
    </div>
  );
}

function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

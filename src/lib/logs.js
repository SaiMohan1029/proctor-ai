import { db } from "./firebase";
import {
  addDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore";

export async function markAttendance({ uid, name, examId }) {
  await addDoc(collection(db, "attendance"), {
    uid,
    name,
    examId,
    timestamp: serverTimestamp(),
  });
}

export async function logViolation({ uid, name, examId, type }) {
  await addDoc(collection(db, "violations"), {
    uid,
    name,
    examId,
    type,
    timestamp: serverTimestamp(),
  });
}

export async function saveAttempt({
  uid,
  name,
  examId,
  score,
  total,
  violations,
}) {
  await addDoc(collection(db, "attempts"), {
    uid,
    name,
    examId,
    score,
    total,
    violations,
    submittedAt: serverTimestamp(),
  });
}

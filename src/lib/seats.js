import { db } from "./firebase";
import {
  doc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

const LIMITS = { student: 5, admin: 2 };

// global seats doc
const SEAT_DOC_ID = "global";

function sessionId(uid) {
  return `${SEAT_DOC_ID}_${uid}`;
}

export async function claimGlobalSeat({ uid, name, role }) {
  const seatRef = doc(db, "appSeats", SEAT_DOC_ID);
  const sessRef = doc(db, "activeSessions", sessionId(uid));

  const limit = LIMITS[role] ?? 0;
  if (!limit) throw new Error("Invalid role.");

  await runTransaction(db, async (tx) => {
    const sessSnap = await tx.get(sessRef);
    if (sessSnap.exists()) {
      tx.update(sessRef, { lastSeenAt: serverTimestamp() });
      return;
    }

    const seatSnap = await tx.get(seatRef);
    const seat = seatSnap.exists()
      ? seatSnap.data()
      : { activeStudents: 0, activeAdmins: 0 };

    const key = role === "admin" ? "activeAdmins" : "activeStudents";
    const current = Number(seat[key] || 0);

    if (current >= limit) {
      throw new Error(
        role === "admin"
          ? "Only 2 admins allowed at a time."
          : "Only 5 students allowed at a time."
      );
    }

    tx.set(
      seatRef,
      {
        activeStudents:
          Number(seat.activeStudents || 0) + (role === "student" ? 1 : 0),
        activeAdmins:
          Number(seat.activeAdmins || 0) + (role === "admin" ? 1 : 0),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    tx.set(sessRef, {
      uid,
      role,
      name: name || "—",
      startedAt: serverTimestamp(),
      lastSeenAt: serverTimestamp(),
    });
  });
}

export async function heartbeatGlobalSeat({ uid }) {
  const sessRef = doc(db, "activeSessions", sessionId(uid));
  await runTransaction(db, async (tx) => {
    const sessSnap = await tx.get(sessRef);
    if (!sessSnap.exists()) return;
    tx.update(sessRef, { lastSeenAt: serverTimestamp() });
  });
}

export async function releaseGlobalSeat({ uid, role }) {
  const seatRef = doc(db, "appSeats", SEAT_DOC_ID);
  const sessRef = doc(db, "activeSessions", sessionId(uid));

  await runTransaction(db, async (tx) => {
    const sessSnap = await tx.get(sessRef);
    if (!sessSnap.exists()) return;

    const seatSnap = await tx.get(seatRef);
    const seat = seatSnap.exists()
      ? seatSnap.data()
      : { activeStudents: 0, activeAdmins: 0 };

    const key = role === "admin" ? "activeAdmins" : "activeStudents";
    const current = Math.max(0, Number(seat[key] || 0) - 1);

    tx.set(seatRef, { [key]: current, updatedAt: serverTimestamp() }, { merge: true });
    tx.delete(sessRef);
  });
}

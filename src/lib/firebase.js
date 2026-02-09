import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDPfsSUhk3Q1QnHhJNvm_cEexxj5K9EcsQ",
  authDomain: "proctorai-c987b.firebaseapp.com",
  projectId: "proctorai-c987b",
  storageBucket: "proctorai-c987b.firebasestorage.app",
  messagingSenderId: "620544163970",
  appId: "1:620544163970:web:65b934d692c29261adb49b",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

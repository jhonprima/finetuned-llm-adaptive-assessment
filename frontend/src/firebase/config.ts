import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
// 1. Import Firestore
import { getFirestore } from "firebase/firestore"; 

const firebaseConfig = {
  apiKey: "AIzaSyAPr5sEv9JLxUeLs7TaKuijfCI_hmG0fKY",
  authDomain: "finetunedbv1.firebaseapp.com",
  projectId: "finetunedbv1",
  storageBucket: "finetunedbv1.firebasestorage.app",
  messagingSenderId: "112212555606",
  appId: "1:112212555606:web:e7e386f6e45a70a1a8c8f7",
  measurementId: "G-844N31J06Q"
};

// Mencegah inisialisasi ganda (Best Practice di Next.js)
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Auth
export const auth = getAuth(app);

// 2. Inisialisasi & Export Database (db)
export const db = getFirestore(app);
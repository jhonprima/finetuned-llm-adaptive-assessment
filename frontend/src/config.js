import { initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: "AIzaSyAPr5sEv9JLxUeLs7TaKuijfCI_hmG0fKY",
  authDomain: "finetunedbv1.firebaseapp.com",
  projectId: "finetunedbv1",
  storageBucket: "finetunedbv1.firebasestorage.app",
  messagingSenderId: "112212555606",
  appId: "1:112212555606:web:e7e386f6e45a70a1a8c8f7",
  measurementId: "G-844N31J06Q"
};

export const app = initializeApp(firebaseConfig);

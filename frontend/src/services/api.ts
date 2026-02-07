import { auth } from "@/src/firebase/config";
import { getIdToken } from "firebase/auth";

export const submitAssessment = async (userId: string, quizId: string, answers: Record<string, string>) => {
  const user = auth.currentUser;
  if (!user) throw new Error("User belum login.");

  // Ambil token dari Firebase Auth
  const token = await getIdToken(user, true);

  const response = await fetch("http://127.0.0.1:8000/api/v1/assessment/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}` // ✅ tambahkan token ke header
    },
    body: JSON.stringify({
      user_id: user.uid,
      quiz_id: quizId,
      answers: answers
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Gagal kirim hasil quiz:", errorText);
    throw new Error(`Gagal mengirim hasil quiz (${response.status})`);
  }

  return response.json();
};

// File: frontend/app/dashboard/courses/[courseId]/pre-test/page.tsx
// (File BARU - Halaman UI untuk Pre-Test)
//
// SINKRONISASI:
// - Memanggil 'submitAssessmentApi' (dari File 1 Frontend).
// - Mengirim data 'PretestSubmission' (dari File 19 Frontend).
// - Menerima data 'PretestResult' (dari File 19 Frontend).
// - ID Soal (q1, q2...) SINKRON dengan 'api/assessment.py' (File 17 Backend).

"use client";

import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';

// Impor "Sistem Saraf" (File 1 Frontend)
import { submitAssessmentApi } from '../../../lib/api'; // (Naik 4 level)
// Impor "Kamus Data" (File 19 Frontend)
import { PretestSubmission, PretestResult, AnswerSubmission } from '../../../types/assessment';

// --- Soal Pre-Test (Palsu/Hardcoded) ---
// SINKRONISASI: ID Pertanyaan (q1, q2...) HARUS SAMA
// dengan Kunci Jawaban (MOCK_CORRECT_ANSWERS) di backend (File 17)
const PRETEST_QUESTIONS = [
  { id: "q1", text: "Apa kepanjangan dari 'VPN'?", options: ["a", "b", "c", "d"] },
  { id: "q2", text: "Manakah dari berikut ini yang merupakan contoh malware?", options: ["a", "b", "c", "d"] },
  { id: "q3", text: "Apa itu 'Phishing'?", options: ["a", "b", "c", "d"] },
  { id: "q4", text: "Apa tujuan utama dari 'Firewall'?", options: ["a", "b", "c", "d"] },
  { id: "q5", text: "Metode otentikasi apa yang paling aman?", options: ["a", "b", "c", "d"] },
  { id: "q6", text: "Apa itu 'Ransomware'?", options: ["a", "b", "c", "d"] },
  { id: "q7", text: "Apa kepanjangan dari 'DoS'?", options: ["a", "b", "c", "d"] },
  { id: "q8", text: "Manakah yang BUKAN merupakan prinsip keamanan informasi 'CIA Triad'?", options: ["a", "b", "c", "d"] },
  { id: "q9", text: "Apa itu 'Social Engineering'?", options: ["a", "b", "c", "d"] },
  { id: "q10", text: "Apa fungsi dari 'HTTPS'?", options: ["a", "b", "c", "d"] },
];
// --------------------------------------------------------

export default function PreTestPage() {
  const router = useRouter();
  const params = useParams(); // Hook untuk mengambil parameter URL
  
  // Ambil courseId dari URL (misal: 'cybersecurity_101')
  const courseId = params.courseId as string; 
  // (Kita akan gunakan 'pre-test-cybersecurity' sebagai test_id palsu)
  const testId = "pre-test-cybersecurity-v1";

  // State untuk menyimpan jawaban {q1: "a", q2: "c", ...}
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PretestResult | null>(null); // State untuk hasil

  // Fungsi untuk menangani perubahan jawaban
  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  // Fungsi untuk submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // 1. Konversi 'answers' (Dict) menjadi 'List[AnswerSubmission]'
    //    (Sesuai Skema Pydantic File 15 ANDA)
    const formattedAnswers: AnswerSubmission[] = Object.entries(answers).map(
      ([question_id, answer]) => ({
        question_id,
        answer
      })
    );

    // Periksa apakah semua 10 soal sudah dijawab
    if (formattedAnswers.length < PRETEST_QUESTIONS.length) {
      setError("Harap jawab semua pertanyaan sebelum mengirim.");
      setLoading(false);
      return;
    }
    
    // 2. Buat body 'PretestSubmission'
    const submissionData: PretestSubmission = {
      test_id: testId,
      course_id: courseId,
      answers: formattedAnswers
    };

    try {
      // 3. Panggil API (dari File 1 Frontend yang baru kita update)
      //    (Interceptor akan otomatis melampirkan token)
      const resultData: PretestResult = await submitAssessmentApi(submissionData);
      
      // 4. Tampilkan hasil (Skor, Level, Feedback)
      setResult(resultData);
      console.log("Pre-Test berhasil disubmit!", resultData);

    } catch (err: any) {
      console.error(err);
      const errorMessage = err.response?.data?.detail || err.message || 'Gagal mengirim assessment.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // --- UI ---
  
  // Tampilan #1: Jika hasil sudah ada, tampilkan hasil
  if (result) {
    return (
      <div className="container mt-4">
        <h1>Hasil Pre-Test Anda</h1>
        <div className="alert alert-info mt-4">
          <h4 className="alert-heading">Level Ditentukan: {result.level}</h4>
          <p>Skor Anda: <strong>{result.score.toFixed(0)} / 100</strong></p>
          <hr />
          <p className="mb-0"><strong>Feedback:</strong> {result.feedback}</p>
        </div>
        <button 
          className="btn btn-primary" 
          onClick={() => router.push(`/dashboard/courses/${courseId}`)} // Arahkan ke Halaman Modul (nanti)
        >
          Lanjutkan ke Modul
        </button>
      </div>
    );
  }

  // Tampilan #2: Jika hasil belum ada, tampilkan form kuis
  return (
    <div className="container mt-4">
      <h1>Pre-Test: {courseId.replace('_', ' ')}</h1>
      <p>Silakan jawab semua pertanyaan di bawah ini untuk menentukan level belajar Anda.</p>
      
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {PRETEST_QUESTIONS.map((q, index) => (
          <div key={q.id} className="card mb-3 shadow-sm">
            <div className="card-body">
              <h5 className="card-title">{index + 1}. {q.text}</h5>
              {/* Render Opsi (Pilihan Ganda) */}
              {q.options.map(option => (
                <div key={option} className="form-check">
                  <input
                    className="form-check-input"
                    type="radio"
                    name={q.id}
                    id={`${q.id}-${option}`}
                    value={option}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    checked={answers[q.id] === option}
                    disabled={loading}
                  />
                  <label className="form-check-label" htmlFor={`${q.id}-${option}`}>
                    Opsi {option.toUpperCase()}
                  </label>
                </div>
              ))}
            </div>
          </div>
        ))}
        
        <button 
          type="submit" 
          className="btn btn-success w-100 btn-lg mt-3"
          disabled={loading}
        >
          {loading ? 'Menyimpan...' : 'Selesai & Kirim Jawaban'}
        </button>
      </form>
    </div>
  );
}
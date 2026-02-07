// File: frontend/types/assessment.ts
// (File BARU - Kamus Data TypeScript untuk Assessment)
//
// SINKRONISASI:
// - Dibuat agar 100% SAMA PERSIS dengan 'backend_ai/app/models/assessment.py' (File 15) ANDA.

/**
 * Sesuai Pydantic model 'AnswerSubmission' di backend
 */
export interface AnswerSubmission {
  question_id: string;
  answer: any; // 'Any' di Pydantic -> 'any' di TS (untuk Pilihan Ganda/Esai)
}

/**
 * Sesuai Pydantic model 'PretestSubmission' di backend
 * Ini adalah data yang kita KIRIM ke backend.
 */
export interface PretestSubmission {
  test_id: string;
  course_id: string;
  answers: AnswerSubmission[]; // List[AnswerSubmission] -> AnswerSubmission[]
}

/**
 * Sesuai Pydantic model 'PretestResult' di backend
 * Ini adalah data yang kita TERIMA dari backend.
 */
export interface PretestResult {
  submission_id: string;
  score: number; // float -> number
  level: string;
  feedback: string;
  // Optional[Dict[str, int]] -> { [key: string]: number } | null | undefined
  skor_dimensi?: { [key: string]: number } | null; 
}
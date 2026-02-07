// File: frontend/types/quiz.ts
// (File BARU - Kamus Data TypeScript untuk AI Quiz Generator)
//
// SINKRONISASI:
// - Dibuat agar 100% SAMA PERSIS dengan 'backend_ai/app/models/quiz.py' (File 23).
// - SUDAH DIUPDATE dengan 'lesson_id'

// --- 1. Tipe Request (Apa yang dikirim Frontend) ---
/**
 * Sesuai Pydantic model 'QuizGenerationRequest' di backend
 */
export interface QuizGenerationRequest {
  course_id: string;
  
  // [TAMBAHAN BARU] Wajib ada agar sinkron dengan Backend!
  lesson_id: string; 
  
  level: string;
  num_questions: number;
  num_multiple_choice: number;
  num_essay: number;
}

// --- 2. Tipe Response (Apa yang dikirim Backend) ---

/**
 * Sesuai Pydantic model 'QuizQuestion' di backend
 */
export interface QuizQuestion {
  question_text: string;
  type: 'multiple_choice' | 'essay';
  options?: { [key: string]: string } | null;
  correct_answer: any; 
  explanation: string;
  difficulty: string;
}

/**
 * Sesuai Pydantic model 'QuizGenerationResponse' di backend
 */
export interface QuizGenerationResponse {
  test_id: string;
  course_id: string;
  level: string;
  questions: QuizQuestion[];
}
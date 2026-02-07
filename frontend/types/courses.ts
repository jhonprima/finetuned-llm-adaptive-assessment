// File: frontend/types/courses.ts
// (Pembaruan - Menambahkan 'CourseCreate' untuk form Dosen)
//
// SINKRONISASI:
// - Dibuat agar 100% SAMA PERSIS dengan 'backend_ai/app/models/courses.py' (File 15-Baru).

// --- TAMBAHAN BARU (LANGKAH 5 KITA) ---
/**
 * Sesuai Pydantic model 'CourseCreate' di backend.
 * Ini adalah data yang kita KIRIM saat Dosen membuat kursus.
 */
export interface CourseCreate {
  title: string;
  description: string;
}
// -------------------------------------


// --- Tipe Data LAMA ANDA (Sudah 100% Benar) ---

export interface Test {
    /** Sesuai Pydantic model 'Test' di backend */
    test_id: string;
    title: string;
    type: string; // misal: "pre-test", "quiz"
    total_questions: number;
}

export interface Lesson {
    /** Sesuai Pydantic model 'Lesson' di backend */
    lesson_id: string;
    title: string;
    order: number;
    content_summary: string;
    duration_minutes: number;
    tests: Test[]; // Daftar tes/kuis untuk pelajaran ini
}

export interface CourseDetail {
    /** * Sesuai Pydantic model 'CourseDetail' di backend.
     * Ini adalah tipe data untuk DAFTAR kursus
     * DAN untuk DETAIL kursus.
     */
    course_id: string;
    title: string;
    description: string;
    instructor_id: string;
    lessons: Lesson[]; // (Akan kosong saat di halaman daftar, 
                       //  akan terisi saat di halaman detail)
}
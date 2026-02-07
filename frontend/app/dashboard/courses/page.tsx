// File: frontend/app/dashboard/courses/page.tsx
// (Pembaruan FINAL - Mengganti placeholder dengan halaman 'live')
//
// SINKRONISASI:
// - Memanggil 'getCoursesApi' (dari File 1 Frontend).
// - Merender data 'CourseDetail[]' (dari File 18 Frontend).
// - Mengarahkan ke alur 'pre-test' (sesuai permintaan Anda).

"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

// Impor "Sistem Saraf" (File 1 Frontend)
import { getCoursesApi } from '../../../lib/api'; 
// Impor "Kamus Data" (File 18)
import { CourseDetail } from '../../../types/courses';
// Impor Ikon (Opsional, tapi bagus)
import { BookOpen, CheckCircle } from 'lucide-react';

export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseDetail[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // --- 1. Pengambilan Data saat Halaman Dimuat ---
  useEffect(() => {
    const fetchCourses = async () => {
      setIsLoading(true);
      try {
        // Panggil "Sistem Saraf" kita (File 1 Frontend)
        // (Interceptor akan otomatis melampirkan token)
        const data: CourseDetail[] = await getCoursesApi();
        setCourses(data);
      } catch (err: any) {
        console.error("Gagal mengambil kursus:", err);
        setError(err.response?.data?.detail || "Gagal memuat data kursus.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourses();
  }, []); // [] = Jalankan sekali saat halaman dimuat

  // --- 2. Fungsi Handler (Sesuai Alur Anda) ---
  const handleCourseClick = (courseId: string) => {
    // Sesuai alur Anda: Klik kursus -> Wajib Pre-Test
    // Kita arahkan ke halaman Pre-Test dinamis (yang akan kita buat nanti)
    router.push(`/dashboard/courses/${courseId}/pre-test`);
  };

  // --- 3. Render Tampilan (UI) ---

  // Tampilan Loading
  if (isLoading) {
    return (
      <div>
        <h1>Materi Kursus (Courses)</h1>
        <div className="d-flex justify-content-center mt-5">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  // Tampilan Error
  if (error) {
    return (
      <div>
        <h1>Materi Kursus (Courses)</h1>
        <div className="alert alert-danger mt-3">{error}</div>
      </div>
    );
  }

  // Tampilan Sukses (Data Dimuat)
  return (
    <div>
      <h1 className="mb-4">Materi Kursus (Courses)</h1>
      
      {/* Sesuai permintaan Anda, kita tampilkan placeholder jika
          Dosen belum mengunggah modul (yaitu, jika DB kosong) */}
      {courses.length === 0 ? (
        <div className="alert alert-info">
          <CheckCircle size={24} className="me-2" />
          Anda sudah 100% up-to-date! Belum ada kursus baru yang tersedia saat ini.
          (Silakan minta Dosen/Admin untuk mengunggah modul di Firestore).
        </div>
      ) : (
        <div className="row g-4">
          {/* Loop (map) semua kursus dari Firestore */}
          {courses.map((course) => (
            <div key={course.course_id} className="col-md-6 col-lg-4">
              <div className="card h-100 shadow-sm">
                <div className="card-body d-flex flex-column">
                  <h5 className="card-title">{course.title}</h5>
                  <p className="card-text text-muted flex-grow-1">
                    {course.description}
                  </p>
                  
                  {/* --- Tombol Aksi (Sesuai Alur Anda) --- */}
                  <button
                    onClick={() => handleCourseClick(course.course_id)}
                    className="btn btn-primary w-100 mt-3"
                  >
                    <BookOpen size={16} className="me-2" />
                    Mulai Belajar (Mulai Pre-Test)
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
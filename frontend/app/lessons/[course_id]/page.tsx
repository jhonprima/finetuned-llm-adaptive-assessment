// File: frontend/app/lessons/[course_id]/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../../../hooks/useAuth";

// --- Tipe Data ---
interface Test {
  test_id: string;
  title: string;
  type?: string;
  total_questions?: number;
}

interface Lesson {
  lesson_id: string;
  title: string;
  content_summary?: string;
  duration_minutes: number;
  order: number;
  tests?: Test[];
}

interface CourseDetail {
  course_id: string;
  title: string;
  description: string;
  instructor_id?: string;
  lessons: Lesson[];
}

// --- Komponen ---
export default function LessonsPage() {
  const { user, token, isAuthenticated, isClient } = useAuth();
  const params = useParams();
  const router = useRouter();
  const courseId = params.course_id as string | undefined;

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isClient || !isAuthenticated || !token || !courseId) return;

    const fetchCourse = async () => {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`http://localhost:8000/api/v1/courses/${courseId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.detail || "Gagal mengambil detail kursus.");
        }

        const data: CourseDetail = await res.json();

        // Urutkan lessons berdasarkan 'order'
        data.lessons.sort((a, b) => a.order - b.order);
        setCourse(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCourse();
  }, [isClient, isAuthenticated, token, courseId]);

  // --- Loading / Error ---
  if (!courseId) {
    return <div className="alert alert-warning mt-4">Course ID tidak ditemukan.</div>;
  }

  if (loading) {
    return (
      <div className="alert alert-info text-center mt-5">
        <div className="spinner-border spinner-border-sm me-2" role="status"></div>
        Memuat materi pembelajaran...
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-danger mt-4">Error: {error}</div>;
  }

  if (!course) {
    return <div className="alert alert-warning mt-4">Kursus tidak ditemukan.</div>;
  }

  // --- Tampilan Halaman ---
  return (
    <div className="container mt-4">
      <div className="p-4 mb-4 rounded text-body-emphasis bg-body-secondary">
        <h1 className="display-4 fst-italic">{course.title}</h1>
        <p className="lead my-3">{course.description}</p>
      </div>

      <div className="row g-5">
        {/* Lessons */}
        <div className="col-md-8">
          <h3 className="pb-4 mb-4 fst-italic border-bottom">Materi Pembelajaran</h3>
          {course.lessons.length > 0 ? (
            <div className="list-group shadow-sm">
              {course.lessons.map((lesson) => (
                <Link
                  href={`/lessons/${course.course_id}/${lesson.lesson_id}`}
                  key={lesson.lesson_id}
                  className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                >
                  <div>
                    <h5 className="mb-1">{lesson.title}</h5>
                    <small>{lesson.content_summary || "Klik untuk membaca materi"}</small>
                  </div>
                  <span className="badge bg-primary rounded-pill">{lesson.duration_minutes} Min</span>
                </Link>
              ))}
            </div>
          ) : (
            <p>Belum ada materi pembelajaran untuk kursus ini.</p>
          )}
        </div>

        {/* Tests */}
        <div className="col-md-4">
          <div className="position-sticky" style={{ top: "2rem" }}>
            <div className="p-4 mb-3 bg-body-tertiary rounded">
              <h4 className="fst-italic">Kuis & Ujian</h4>
              {course.lessons.flatMap(l => l.tests || []).length > 0 ? (
                <div className="list-group">
                  {course.lessons.flatMap(l => l.tests || []).map((test) => (
                    <Link
                      href={`/quiz/${test.test_id}`}
                      key={test.test_id}
                      className="list-group-item list-group-item-action list-group-item-success"
                    >
                      {test.title}
                    </Link>
                  ))}
                </div>
              ) : (
                <p>Belum ada kuis untuk kursus ini.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// File: frontend/lib/api.ts
// (VERSI FINAL & TEROPTIMASI)

import axios from 'axios';
// Impor Tipe Data
import { Token, UserPublic, UserChangePassword, UserUpdateProfile } from '../types/auth'; 
import { CourseDetail } from '../types/courses';
import { PretestSubmission, PretestResult } from '../types/assessment';
import { QuizGenerationRequest, QuizGenerationResponse } from '../types/quiz';
import { DashboardStats } from '../types/dashboard';

// --- KONFIGURASI API ---
// Menggunakan 'localhost' seringkali lebih stabil daripada IP di beberapa sistem
const API_URL = 'http://localhost:8000/api/v1'; 

// Buat instance axios
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// --- Interceptor (Otomatis melampirkan token) ---
api.interceptors.request.use(
  (config) => {
    // Jangan lampirkan token untuk login/register
    if (
      !config.url?.endsWith('/auth/login') &&
      !config.url?.endsWith('/auth/register')
    ) {
      const token = localStorage.getItem('accessToken');
      if (token) {
        config.headers['Authorization'] = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// =====================================================
// 1. OTENTIKASI & USER PRIBADI
// =====================================================
export const loginUserApi = async (email: string, password: string): Promise<Token> => {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
};

export const registerUserApi = async (email: string, password: string, fullName: string): Promise<Token> => {
  const response = await api.post('/auth/register', { email, password, full_name: fullName });
  return response.data;
};

export const getMyProfileApi = async (): Promise<UserPublic> => {
    const response = await api.get('/users/me');
    return response.data;
}

export const changePasswordApi = async (data: UserChangePassword): Promise<{ message: string }> => {
  const response = await api.post('/users/change-password', data);
  return response.data;
}

export const updateProfileApi = async (data: UserUpdateProfile): Promise<UserPublic> => {
  const response = await api.patch('/users/me', data);
  return response.data;
}

// =====================================================
// 2. MANAJEMEN MAHASISWA (FITUR DOSEN)
// =====================================================

// Ambil Daftar Semua Mahasiswa
export const getAllStudentsApi = async (): Promise<UserPublic[]> => {
  const response = await api.get('/users/');
  return response.data;
}

// Ambil Detail Progress Mahasiswa (Profil + Nilai)
export const getStudentProgressApi = async (userId: string) => {
  console.log(`API: Mengambil progress untuk user ${userId}...`);
  try {
    const response = await api.get(`/users/${userId}/progress`);
    return response.data;
  } catch (error) {
    console.error("❌ Gagal mengambil progress:", error);
    throw error; // Lempar error agar UI bisa menampilkan pesan error
  }
};

// Update Status Akun
export const updateUserStatusApi = async (userId: string, isActive: boolean) => {
  const response = await api.patch(`/users/${userId}/status`, { is_active: isActive });
  return response.data;
};

// Hapus User
export const deleteUserApi = async (userId: string) => {
  const response = await api.delete(`/users/${userId}`);
  return response.data;
};

// =====================================================
// 3. FITUR AI (RAG & QUIZ GENERATOR)
// =====================================================
export const askRagApi = async (prompt: string) => {
  const response = await api.post('/ai/ask_rag', { prompt });
  return response.data;
};

export const generateQuizApi = async (data: QuizGenerationRequest): Promise<QuizGenerationResponse> => {
  console.log("API: Generate Quiz...");
  const response = await api.post('/ai/generate_quiz', data);
  return response.data; 
}

export const getQuizzesByCourseApi = async (courseId: string) => {
  try {
    const response = await api.get(`/ai/list/${courseId}`);
    return response.data; 
  } catch (error) {
    console.error("❌ Gagal mengambil daftar kuis:", error);
    return [];
  }
};

// =====================================================
// 4. DASHBOARD STATISTICS
// =====================================================
export const getDashboardStatsApi = async (): Promise<DashboardStats> => {
  const response = await api.get('/dashboard/stats');
  return response.data;
}

// =====================================================
// 5. KURSUS & ASSESSMENT (MAHASISWA)
// =====================================================

export const getCoursesApi = async (): Promise<CourseDetail[]> => {
    // PERBAIKAN: Tambahkan '/' di belakang agar tidak kena Redirect 307
    const response = await api.get('/courses/'); 
    return response.data;
}

export const getCourseDetailApi = async (courseId: string): Promise<CourseDetail> => {
    const response = await api.get(`/courses/${courseId}`);
    return response.data;
}

export const createCourseApi = async (formData: FormData): Promise<CourseDetail> => {
    // PERBAIKAN UTAMA:
    // 1. Tambahkan '/' di akhir URL.
    // 2. Timpa header 'Content-Type' jadi 'multipart/form-data' agar file bisa terbaca.
    const response = await api.post('/courses/', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
}

// Submit Pre-test
export const submitAssessmentApi = async (submissionData: PretestSubmission): Promise<PretestResult> => {
    const response = await api.post('/assessment/submit', submissionData);
    return response.data;
}

// Ambil Riwayat Submission Siswa (Profil Sendiri)
export const getStudentSubmissionsApi = async (): Promise<{ submissions: any[] }> => {
    const response = await api.get('/assessment/user/submissions');
    return response.data; 
}

// Ambil Detail Soal Kuis
export const getQuizDetailApi = async (testId: string) => {
  const response = await api.get(`/assessment/${testId}`);
  return response.data;
};

// Submit Jawaban Kuis
export const submitQuizApi = async (testId: string, answers: Record<string, any>) => {
  const response = await api.post('/assessment/submit', {
    test_id: testId,
    answers: answers
  });
  return response.data; 
};

export const getPretestByCourseApi = async (courseId: string) => {
  try {
    const response = await api.get(`/assessment/course/${courseId}/pretest`);
    return response.data;
  } catch (error) {
    console.error("❌ Error getPretestByCourseApi:", error);
    throw error;
  }
};

export const getAssessmentsListApi = async (courseId: string) => {
  try {
    const response = await api.get(`/assessment/list/${courseId}`);
    return response.data; 
  } catch (error) {
    console.error("❌ Error fetch assessments:", error);
    return [];
  }
};

export default api;
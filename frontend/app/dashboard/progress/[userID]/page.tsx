"use client";

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation'; 
import { TrendingUp, BookOpen, BarChart2, Calendar, ChevronLeft, User as UserIcon } from 'lucide-react';
import { getCoursesApi, getStudentProgressApi } from '../../../../lib/api'; 
import { useAuth } from '../../../../hooks/useAuth';
import styles from './page.module.css'; 

// ... Interface tetap sama ...

export default function StudentProgressDetail() {
  const router = useRouter();
  const params = useParams(); 
  const { user } = useAuth(); 
  
  // ---------------------------------------------------------
  // 🔧 PERBAIKAN DI SINI (Sesuaikan dengan nama folder [userID])
  // ---------------------------------------------------------
  // Karena nama folder Anda [userID], maka params-nya adalah params.userID
  const targetUserId = (params?.userID || params?.userId) as string; 
  // ---------------------------------------------------------

  const [isLoading, setIsLoading] = useState(true);
  const [courseProgress, setCourseProgress] = useState<any[]>([]);
  const [studentProfile, setStudentProfile] = useState<any>(null); 
  const [stats, setStats] = useState({ totalTests: 0, averageScore: 0, highestScore: 0 });
  const [error, setError] = useState<string | null>(null); // State untuk Error UI

  // Debugging: Cek apakah ID terbaca
  useEffect(() => {
    console.log("DEBUG PARAMETER:", params);
    console.log("TARGET USER ID:", targetUserId);
  }, [params, targetUserId]);

  useEffect(() => {
    const fetchData = async () => {
      if (!targetUserId) {
          console.warn("⚠️ User ID tidak ditemukan di URL. Cek nama folder [userID] vs params.");
          return;
      }
      
      setIsLoading(true);
      setError(null);

      try {
        console.log(`🚀 Memulai fetch data untuk ID: ${targetUserId}`);
        
        // 1. Panggil API Progress
        const progressData = await getStudentProgressApi(targetUserId);
        console.log("✅ Data Progress Diterima:", progressData);

        const courses = await getCoursesApi();

        // 2. Set Data
        setStudentProfile(progressData.user);

        // 3. Olah Data (Logika mapping tetap sama seperti sebelumnya...)
        const submissions: any[] = progressData.all_submissions || [];
        
        // --- LOGIKA STATISTIK ---
        const allScores = submissions.map(s => s.score);
        const totalTests = submissions.length;
        const averageScore = totalTests > 0 ? Math.round(allScores.reduce((a, b) => a + b, 0) / totalTests) : 0;
        const highestScore = totalTests > 0 ? Math.max(...allScores) : 0;
        setStats({ totalTests, averageScore, highestScore });

        // --- LOGIKA MAPPING KURSUS ---
        const mappedProgress = courses.map((course: any) => {
          const courseSubs = submissions.filter(s => s.course_id === course.course_id);
          const pretest = courseSubs.find(s => s.test_type === 'pre_test');
          
          const quizzes = courseSubs
            .filter(s => s.test_type === 'quiz')
            .map(q => ({
              topic: q.topic || "Materi Tanpa Judul",
              score: q.score,
              level: q.level || "Medium",
              date: q.submitted_at,
              type: 'quiz'
            }));

          const quizScores = courseSubs.filter(s => s.test_type === 'quiz').map(s => s.score);
          const courseAvg = quizScores.length > 0 
            ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length) 
            : null;

          return {
            course_id: course.course_id,
            title: course.title,
            pretestScore: pretest ? pretest.score : null,
            quizzes: quizzes,
            averageScore: courseAvg
          };
        });

        setCourseProgress(mappedProgress);
        
      } catch (err: any) {
        console.error("❌ Gagal memuat data:", err);
        setError(err.message || "Gagal mengambil data dari server.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [targetUserId]);

  const handleBack = () => {
    if (user?.role === 'instructor')
       router.push('/dashboard/manage-users');
    else router.push('/dashboard');
  };

  if (isLoading) return (
      <div className="flex justify-center items-center min-h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-2"></div>
          Memuat Data... (ID: {targetUserId})
      </div>
  );

  if (error) return (
      <div className="p-8 text-center text-red-600 bg-red-50 rounded-xl border border-red-200 m-8">
          <h3 className="font-bold text-lg">Gagal Memuat Data</h3>
          <p>{error}</p>
          <button onClick={() => window.location.reload()} className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
              Coba Lagi
          </button>
      </div>
  );

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8 bg-gray-50 min-h-screen">
      {/* Header & Back Button */}
      <button onClick={handleBack} className="flex items-center text-gray-500 hover:text-gray-900 font-medium mb-4">
        <ChevronLeft size={20} className="me-1" />
        {user?.role === 'instructor' ? 'Kembali ke Manajemen Mahasiswa' : 'Kembali ke Dashboard'}
      </button>

      {/* Profil Header */}
      <div className={`${styles.animatedItem} bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-6`}>
         <div className="bg-blue-100 p-4 rounded-full text-blue-600">
            <UserIcon size={40} />
         </div>
         <div>
            <h1 className="text-2xl font-bold text-gray-900">{studentProfile?.full_name || 'Mahasiswa'}</h1>
            <p className="text-gray-500">{studentProfile?.email}</p>
            <div className="flex gap-2 mt-2">
                 <span className={`px-3 py-1 rounded-full text-xs font-bold ${studentProfile?.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {studentProfile?.is_active ? 'Aktif' : 'Nonaktif'}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-600 border">
                    UID: {targetUserId}
                </span>
            </div>
         </div>
      </div>

      {/* Statistik Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
            { label: 'Total Ujian', value: stats.totalTests, icon: <BookOpen size={28}/>, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Rata-Rata Nilai', value: stats.averageScore, icon: <BarChart2 size={28}/>, color: 'text-purple-600', bg: 'bg-purple-50' },
            { label: 'Nilai Tertinggi', value: stats.highestScore, icon: <TrendingUp size={28}/>, color: 'text-emerald-600', bg: 'bg-emerald-50' }
        ].map((stat, idx) => (
            <div key={idx} className={`bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 ${styles.animatedItem}`} style={{ animationDelay: `${idx * 100}ms` }}>
                <div className={`p-4 rounded-xl ${stat.color} ${stat.bg}`}>{stat.icon}</div>
                <div>
                    <p className="text-sm text-gray-500 font-medium">{stat.label}</p>
                    <h3 className="text-3xl font-bold text-gray-900">{stat.value}</h3>
                </div>
            </div>
        ))}
      </div>

      {/* Detail Kursus */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-gray-800">Detail Per Kursus</h2>
        {courseProgress.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-dashed">
                <p className="text-gray-500">Belum ada data kuis yang dikerjakan.</p>
            </div>
        ) : (
            courseProgress.map((course, index) => (
                <div key={course.course_id} className={`bg-white rounded-2xl shadow-sm overflow-hidden ${styles.animatedItem}`} style={{ animationDelay: `${(index + 3) * 100}ms` }}>
                    <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                        <div>
                            <h3 className="text-lg font-bold text-gray-900">{course.title}</h3>
                            <p className="text-xs text-gray-400">ID: {course.course_id}</p>
                        </div>
                        <div className="text-center px-4 py-2 bg-white border rounded-xl">
                            <span className="block text-xs text-gray-400 font-bold uppercase">Rata-Rata</span>
                            <span className="text-lg font-bold text-gray-800">{course.averageScore ?? '-'}</span>
                        </div>
                    </div>
                    
                    <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {course.quizzes.length > 0 ? (
                            course.quizzes.map((quiz: any, idx: number) => (
                                <div key={idx} className="p-4 border rounded-xl bg-white hover:shadow-sm transition-shadow">
                                    <div className="flex justify-between mb-2">
                                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${quiz.score >= 70 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                            {quiz.score >= 70 ? 'Lulus' : 'Gagal'}
                                        </span>
                                        <span className="text-xs text-gray-400">{new Date(quiz.date).toLocaleDateString()}</span>
                                    </div>
                                    <h4 className="font-bold text-gray-800 text-sm mb-1 line-clamp-2">{quiz.topic}</h4>
                                    <p className="text-xs text-gray-500 mb-3 capitalize">Level: {quiz.level}</p>
                                    <div className="flex justify-between border-t pt-2 mt-auto">
                                        <span className="text-xs text-gray-400">Nilai</span>
                                        <span className={`font-bold ${quiz.score >= 80 ? 'text-emerald-600' : 'text-gray-800'}`}>{quiz.score}</span>
                                    </div>
                                </div>
                            ))
                        ) : (
                             <div className="col-span-full text-center py-4 text-gray-400 text-sm italic">Belum ada kuis modul.</div>
                        )}
                    </div>
                </div>
            ))
        )}
      </div>
    </div>
  );
}
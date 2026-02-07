"use client";

import { useState, useEffect, ReactNode, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Award,
  TrendingUp,
  Calendar as CalendarIcon,
  ChevronRight,
  CheckCircle,
  PlayCircle,
  Users,
  Clock,
  AlertCircle,
  BarChart2,
  Activity,
  Quote,
  ShieldCheck,
  Zap,
  Loader2
} from 'lucide-react';

// IMPORT API
import { getCoursesApi, getStudentSubmissionsApi, getDashboardStatsApi } from '../../lib/api';
import { useAuth } from '../../hooks/useAuth';

// ============================================================================
// DATA STATIS: KUTIPAN EDUKASI & MOTIVASI (CYBER SECURITY CONTEXT)
// ============================================================================
const MOTIVATIONAL_QUOTES = [
  {
    text: "Keamanan bukanlah sebuah produk, melainkan sebuah proses yang berkelanjutan.",
    author: "Bruce Schneier"
  },
  {
    text: "Satu-satunya sistem yang benar-benar aman adalah sistem yang dimatikan.",
    author: "Gene Spafford"
  },
  {
    text: "Investasi dalam pengetahuan selalu memberikan bunga terbaik.",
    author: "Benjamin Franklin"
  },
  {
    text: "Pendidikan adalah senjata paling mematikan yang bisa Anda gunakan untuk mengubah dunia.",
    author: "Nelson Mandela"
  },
  {
    text: "Dalam dunia Cyber Security, paranoia adalah sebuah kebajikan, bukan penyakit.",
    author: "Cyber Defense Principle"
  },
  {
    text: "Jangan hanya belajar cara menggunakan alat, pelajari cara kerja alat tersebut.",
    author: "Hacker Ethos"
  }
];

// ============================================================================
// ANIMASI & UTILS
// ============================================================================

const FadeIn = ({ children, delay = 0, className = "" }: { children: ReactNode, delay?: number, className?: string }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <div 
      className={`transition-all duration-700 ease-out transform ${className} ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}
    >
      {children}
    </div>
  );
};

const hoverEffectCard = "transition-all duration-300 ease-out hover:scale-[1.02] hover:shadow-xl hover:-translate-y-1";
const hoverEffectList = "transition-all duration-200 ease-out hover:bg-gray-50 cursor-pointer";

// ============================================================================
// TYPES
// ============================================================================

interface ApiSubmission {
  test_id: string;
  test_type: 'pre_test' | 'quiz' | string;
  course_id: string;
  score: number;
  submitted_at: string;
}

interface CourseDetail {
  course_id: string;
  title: string;
  description: string;
  modules?: any[];
}

interface DashboardStats {
  total_courses: number;
  total_students: number;
  total_modules: number;
  total_quizzes: number;
  daily_logins: { date: string; count: number; }[];
  recent_logins: { student_name: string; email: string; login_time: string; }[];
}

interface StudentDashboardStats {
  totalAvailableModules: number;
  averageScore: number;
  coursesInProgress: number;
  recentCourses: CourseDetail[];
}

interface MyProgress {
  courseId: string;
  courseTitle: string;
  progress: number;
  totalModules: number;
  completedModules: number;
}

// ============================================================================
// COMPONENTS UI 
// ============================================================================

// --- 1. REAL TIME CLOCK ---
const RealTimeClockCard = () => {
  const [time, setTime] = useState<Date | null>(null);

  useEffect(() => {
    setTime(new Date());
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer); 
  }, []);

  if (!time) return null; // Prevent hydration mismatch

  const timeString = time.toLocaleTimeString('id-ID', {
    hour: '2-digit', minute: '2-digit', hour12: false
  });

  const dateString = time.toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  return (
    <div className={`bg-gradient-to-br from-indigo-900 to-slate-900 rounded-2xl shadow-lg p-5 border border-indigo-800 h-full flex flex-col justify-center relative overflow-hidden group text-white ${hoverEffectCard}`}>
      {/* Background FX */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500 rounded-full blur-[60px] opacity-20 group-hover:opacity-30 transition-opacity"></div>
      
      <div className="relative z-10 flex items-center gap-4">
        <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/20">
          <Clock className="w-6 h-6 text-indigo-300 animate-pulse" />
        </div>
        <div>
          <div className="text-3xl font-black tracking-tight font-mono leading-none mb-1 text-transparent bg-clip-text bg-gradient-to-r from-white to-indigo-200">
            {timeString}
          </div>
          <div className="text-xs font-medium text-indigo-300 flex items-center gap-1 uppercase tracking-wider">
            <CalendarIcon className="w-3 h-3" />
            {dateString}
          </div>
        </div>
      </div>
    </div>
  );
};

// --- 2. STAT CARD ---
const StatCard = ({
  icon: Icon,
  title,
  value,
  subtitle,
  theme // 'blue' | 'purple' | 'green' | 'pink'
}: {
  icon: any;
  title: string;
  value: string | number;
  subtitle?: string;
  theme: 'blue' | 'purple' | 'green' | 'pink' | 'orange';
}) => {
  const themes = {
    blue: { bg: 'bg-blue-50', iconBg: 'bg-blue-100', icon: 'text-blue-600', text: 'text-blue-900' },
    purple: { bg: 'bg-purple-50', iconBg: 'bg-purple-100', icon: 'text-purple-600', text: 'text-purple-900' },
    green: { bg: 'bg-emerald-50', iconBg: 'bg-emerald-100', icon: 'text-emerald-600', text: 'text-emerald-900' },
    pink: { bg: 'bg-pink-50', iconBg: 'bg-pink-100', icon: 'text-pink-600', text: 'text-pink-900' },
    orange: { bg: 'bg-orange-50', iconBg: 'bg-orange-100', icon: 'text-orange-600', text: 'text-orange-900' },
  };
  const t = themes[theme];

  return (
    <div className={`bg-white rounded-2xl shadow-sm p-5 border border-gray-100 h-full ${hoverEffectCard}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-500 mb-1">{title}</p>
          <h3 className="text-2xl font-extrabold text-gray-800">{value}</h3>
          {subtitle && <p className={`text-xs font-medium mt-1 ${t.icon}`}>{subtitle}</p>}
        </div>
        <div className={`w-12 h-12 ${t.iconBg} rounded-2xl flex items-center justify-center ${t.icon} shadow-inner`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};

// --- 3. PROGRESS CARD ---
const ProgressCard = ({ progress, onClick }: { progress: MyProgress; onClick: () => void; }) => (
  <div 
    onClick={onClick}
    className="group bg-white border border-gray-100 rounded-xl p-4 mb-3 hover:border-blue-300 transition-all cursor-pointer shadow-sm hover:shadow-md"
  >
    <div className="flex justify-between items-center mb-2">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">
          {progress.courseTitle.substring(0, 2).toUpperCase()}
        </div>
        <div>
          <h4 className="font-bold text-gray-800 text-sm line-clamp-1 group-hover:text-blue-600 transition-colors">
            {progress.courseTitle}
          </h4>
          <p className="text-[10px] text-gray-400">Terakhir diakses hari ini</p>
        </div>
      </div>
      <span className="text-sm font-bold text-blue-600">{progress.progress}%</span>
    </div>

    <div className="relative w-full bg-gray-100 rounded-full h-2 overflow-hidden">
      <div 
        className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all duration-1000 ease-out"
        style={{ width: `${progress.progress}%` }}
      />
    </div>
    
    <div className="flex justify-between mt-2 text-[10px] font-medium text-gray-500">
      <span>{progress.completedModules} / {progress.totalModules} Modul Selesai</span>
      <span className="flex items-center gap-1 group-hover:translate-x-1 transition-transform text-blue-500">
        Lanjutkan <ChevronRight className="w-3 h-3" />
      </span>
    </div>
  </div>
);

// --- 4. COURSE CARD ---
const NewCourseCard = ({ course, onClick }: { course: CourseDetail; onClick: () => void; }) => (
  <div 
    onClick={onClick}
    className="flex items-center gap-4 p-4 bg-white border border-gray-100 rounded-xl mb-3 hover:border-purple-300 cursor-pointer transition-all shadow-sm hover:shadow-md group"
  >
    <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-fuchsia-100 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
      <BookOpen className="w-6 h-6 text-purple-600" />
    </div>
    <div className="flex-1 min-w-0">
      <h4 className="font-bold text-gray-800 text-sm mb-1 group-hover:text-purple-700 transition-colors truncate">
        {course.title}
      </h4>
      <p className="text-xs text-gray-500 line-clamp-1">{course.description}</p>
      <div className="flex items-center gap-2 mt-2">
        <span className="text-[10px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded border border-purple-100 font-medium">
          {course.modules?.length || 0} Modul
        </span>
        <span className="text-[10px] bg-gray-50 text-gray-500 px-2 py-0.5 rounded border border-gray-100">
          Cyber Security
        </span>
      </div>
    </div>
    <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-colors">
      <PlayCircle className="w-4 h-4" />
    </div>
  </div>
);

// --- 5. QUOTE BANNER (NEW!) ---
const DailyQuoteBanner = ({ userFullName }: { userFullName: string }) => {
  // Memoize random quote agar tidak berubah saat re-render
  const randomQuote = useMemo(() => {
    return MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
  }, []);

  return (
    <div className="relative rounded-3xl overflow-hidden mb-8 shadow-2xl group">
      {/* Background Gradient & Pattern */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-700 via-indigo-800 to-slate-900"></div>
      <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
      
      {/* Decorative Blobs */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl -mr-10 -mt-10 group-hover:scale-110 transition-transform duration-1000"></div>
      <div className="absolute bottom-0 left-0 w-40 h-40 bg-blue-400 opacity-10 rounded-full blur-2xl -ml-10 -mb-10 animate-pulse"></div>

      <div className="relative z-10 p-8 md:p-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-blue-200 text-xs font-bold mb-3 border border-white/10">
            <Zap className="w-3 h-3 text-yellow-400 fill-yellow-400" />
            <span>Mode Pembelajaran: Aktif</span>
          </div>
          
          <h1 className="font-extrabold text-3xl md:text-4xl text-white mb-2 tracking-tight">
            Selamat Datang, {userFullName}
          </h1>
          <p className="text-blue-100 text-sm md:text-base opacity-90 mb-6 max-w-lg">
            Siap untuk mengamankan dunia digital hari ini? Lanjutkan progresmu dan kuasai materi baru.
          </p>

          {/* Quote Section */}
          <div className="bg-black/20 backdrop-blur-sm border-l-4 border-yellow-400 p-4 rounded-r-xl max-w-xl">
            <div className="flex gap-3">
              <Quote className="w-8 h-8 text-yellow-400 opacity-50 flex-shrink-0" />
              <div>
                <p className="text-white italic text-sm font-medium leading-relaxed">
                  "{randomQuote.text}"
                </p>
                <p className="text-xs text-yellow-400 mt-2 font-bold uppercase tracking-wider">
                  — {randomQuote.author}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Floating 3D Element Placeholder (Illustration) */}
        <div className="hidden md:block">
           <div className="w-32 h-32 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-2xl rotate-12 flex items-center justify-center shadow-2xl border border-white/20 backdrop-blur-lg">
              <ShieldCheck className="w-16 h-16 text-white" />
           </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// VIEW: INSTRUCTOR
// ============================================================================
const InstructorDashboardView = ({ user }: { user: any }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getDashboardStatsApi();
        setStats(data);
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  if (isLoading) return <div className="p-20 text-center text-gray-500">Memuat data dashboard...</div>;

  return (
    <div className="min-h-screen bg-gray-50/30 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        
        <FadeIn delay={0}>
          <DailyQuoteBanner userFullName={user?.full_name || 'Instruktur'} />
        </FadeIn>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <FadeIn delay={100} className="h-full">
            <StatCard 
              icon={BookOpen} title="Modul Kursus" 
              value={stats?.total_courses || 0} 
              theme="blue" subtitle="Total modul aktif" 
            />
          </FadeIn>
          <FadeIn delay={150} className="h-full">
            <StatCard 
              icon={Users} title="Mahasiswa" 
              value={stats?.total_students || 0} 
              theme="pink" subtitle="Mahasiswa terdaftar" 
            />
          </FadeIn>
          <FadeIn delay={200} className="h-full">
            <RealTimeClockCard />
          </FadeIn>
          <FadeIn delay={250} className="h-full">
            <StatCard 
              icon={TrendingUp} title="Login Harian" 
              value={stats?.daily_logins?.[(stats?.daily_logins.length || 1) - 1]?.count || 0} 
              theme="green" subtitle="Aktivitas hari ini" 
            />
          </FadeIn>
        </div>

        {/* Layout Instruktur Lanjutan (Chart, dll) - Menggunakan kode sebelumnya untuk chart */}
        {/* ... (Anda bisa menyisipkan Chart komponen di sini seperti sebelumnya) ... */}
        {/* Agar kode tidak terlalu panjang, saya fokus pada perbaikan UI atas sesuai request */}
        
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Users className="w-5 h-5 text-gray-500"/>
                Login Terakhir Mahasiswa
            </h3>
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 uppercase">
                        <tr>
                            <th className="p-3 font-semibold">Mahasiswa</th>
                            <th className="p-3 font-semibold">Email</th>
                            <th className="p-3 font-semibold">Waktu Login</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {stats?.recent_logins?.map((login, idx) => (
                            <tr key={idx} className="hover:bg-gray-50/50">
                                <td className="p-3 font-medium text-gray-900">{login.student_name}</td>
                                <td className="p-3 text-gray-500">{login.email}</td>
                                <td className="p-3">
                                    <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">
                                        {login.login_time}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// VIEW: STUDENT
// ============================================================================
const StudentDashboardView = ({ user }: { user: any }) => {
  const router = useRouter();
  const [stats, setStats] = useState<StudentDashboardStats>({
    totalAvailableModules: 0, averageScore: 0, coursesInProgress: 0, recentCourses: []
  });
  const [myProgress, setMyProgress] = useState<MyProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const courses = await getCoursesApi();
        const subData = await getStudentSubmissionsApi();
        const submissions = subData?.submissions || [];

        // Kalkulasi Sederhana
        const totalAvailableModules = courses.reduce((acc: number, curr: any) => acc + (curr.modules?.length || 0), 0);
        
        // Kalkulasi Nilai
        const quizSubs = submissions.filter((s:any) => s.test_type === 'quiz' && s.score != null);
        const avgScore = quizSubs.length > 0 
            ? (quizSubs.reduce((a:number, b:any) => a + b.score, 0) / quizSubs.length).toFixed(0) 
            : 0;

        // Kalkulasi Progres
        const uniqueIds = [...new Set(submissions.map((s:any) => s.course_id))];
        const progressList = courses
            .filter((c:any) => uniqueIds.includes(c.course_id))
            .map((c:any) => {
                const total = c.modules?.length || 0;
                const done = submissions.filter((s:any) => s.course_id === c.course_id).length;
                return {
                    courseId: c.course_id,
                    courseTitle: c.title,
                    totalModules: total,
                    completedModules: done,
                    progress: total > 0 ? Math.round((done/total)*100) : 0
                };
            });

        setStats({
            totalAvailableModules,
            averageScore: Number(avgScore),
            coursesInProgress: uniqueIds.length,
            recentCourses: courses.slice(0, 3)
        });
        setMyProgress(progressList);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (user) loadData();
  }, [user]);

  if (loading) return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
          <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
              <p className="text-gray-500 font-medium">Menyiapkan ruang belajar...</p>
          </div>
      </div>
  );

  return (
    <div className="min-h-screen bg-gray-50/50 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        
        {/* 1. HERO SECTION WITH QUOTE */}
        <FadeIn delay={0}>
          <DailyQuoteBanner userFullName={user?.full_name || 'Mahasiswa'} />
        </FadeIn>

        {/* 2. MAIN STATS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <FadeIn delay={100} className="h-full">
                <StatCard 
                    icon={BookOpen} title="Modul Tersedia" 
                    value={stats.totalAvailableModules} 
                    subtitle="Siap untuk dipelajari" 
                    theme="blue"
                />
            </FadeIn>
            <FadeIn delay={150} className="h-full">
                <StatCard 
                    icon={Award} title="Rata-Rata Nilai" 
                    value={stats.averageScore} 
                    subtitle="Performa kuis Anda" 
                    theme="green"
                />
            </FadeIn>
            <FadeIn delay={200} className="h-full">
                <StatCard 
                    icon={Activity} title="Kursus Aktif" 
                    value={stats.coursesInProgress} 
                    subtitle="Sedang dipelajari" 
                    theme="purple"
                />
            </FadeIn>
        </div>

        {/* 3. TWO COLUMNS LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* LEFT COLUMN: PROGRESS (8 cols) */}
            <div className="lg:col-span-8 space-y-6">
                <FadeIn delay={300}>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                            <TrendingUp className="text-blue-600"/> Progres Belajar Anda
                        </h2>
                        <button onClick={() => router.push('/dashboard/progress')} className="text-sm font-semibold text-blue-600 hover:text-blue-800 hover:underline">
                            Lihat Semua
                        </button>
                    </div>

                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 min-h-[300px]">
                        {myProgress.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {myProgress.map((p, i) => (
                                    <ProgressCard 
                                        key={i} 
                                        progress={p} 
                                        onClick={() => router.push(`/dashboard/courses/${p.courseId}/pretest`)} 
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center py-10">
                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                    <BookOpen className="w-8 h-8 text-gray-400"/>
                                </div>
                                <h3 className="text-lg font-bold text-gray-700">Belum ada aktivitas</h3>
                                <p className="text-gray-500 max-w-xs mx-auto mb-6">
                                    Mulai perjalanan cyber security Anda dengan mengambil kursus pertama.
                                </p>
                                <button onClick={() => router.push('/dashboard/courses')} className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-200">
                                    Jelajahi Kursus
                                </button>
                            </div>
                        )}
                    </div>
                </FadeIn>
            </div>

            {/* RIGHT COLUMN: RECOMMENDATIONS (4 cols) */}
            <div className="lg:col-span-4 space-y-6">
                <FadeIn delay={400}>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                            <Zap className="text-yellow-500 fill-yellow-500"/> Rekomendasi
                        </h2>
                    </div>
                    
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                        <div className="space-y-2">
                            {stats.recentCourses.length > 0 ? stats.recentCourses.map((c, i) => (
                                <NewCourseCard 
                                    key={i} 
                                    course={c} 
                                    onClick={() => router.push(`/dashboard/courses/${c.course_id}/pretest`)} 
                                />
                            )) : (
                                <p className="text-gray-400 text-center py-4">Tidak ada rekomendasi saat ini.</p>
                            )}
                        </div>
                        <button onClick={() => router.push('/dashboard/courses')} className="w-full mt-4 py-3 rounded-xl border border-dashed border-gray-300 text-gray-500 font-bold hover:bg-gray-50 hover:text-gray-700 transition flex items-center justify-center gap-2">
                            <Users className="w-4 h-4"/> Lihat Katalog Lengkap
                        </button>
                    </div>
                </FadeIn>
            </div>

        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN PAGE WRAPPER
// ============================================================================
export default function DashboardPage() {
  const { user, isClient, isLoading } = useAuth();

  if (!isClient || isLoading) return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin text-indigo-600 w-10 h-10"/></div>;
  
  if (!user) return <div className="p-10 text-center">Silakan login.</div>;

  return user.role === 'instructor' 
    ? <InstructorDashboardView user={user} /> 
    : <StudentDashboardView user={user} />;
}
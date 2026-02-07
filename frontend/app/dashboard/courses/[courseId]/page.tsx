"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  BookOpen, ChevronLeft, Lock, CheckCircle, 
  PlayCircle, RefreshCcw, AlignLeft 
} from 'lucide-react';

import { getCourseDetailApi, generateQuizApi } from '../../../../lib/api'; 
import api from '../../../../lib/api'; 
import MarkdownRenderer from '../../../components/ui/MarkdownRenderer'; 
import { useAuth } from '../../../../hooks/useAuth';
import { CourseDetail, LessonDetail } from '../../../../types/courses';

export default function AdaptiveStudyPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  
  const courseId = params?.courseId as string;

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [activeLesson, setActiveLesson] = useState<LessonDetail | null>(null);
  const [activeLevel, setActiveLevel] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const [userScores, setUserScores] = useState<{ easy: number; medium: number; hard: number }>({
    easy: 0, medium: 0, hard: 0
  });

  // --- LOGIC: FETCH DATA ---
  useEffect(() => {
    if (!courseId) return;

    const fetchData = async () => {
      setIsLoading(true);
      try {
        const courseRes = await getCourseDetailApi(courseId) as unknown as CourseDetail;
        setCourse(courseRes);
        
        const firstLesson = courseRes.lessons && courseRes.lessons.length > 0 ? courseRes.lessons[0] : null;
        if (firstLesson) setActiveLesson(firstLesson);

        try {
            // Ambil history nilai (hanya relevan untuk siswa, tapi kita load saja)
            const subRes = await api.get('/assessment/user/submissions');
            const submissions = subRes.data.submissions || [];
            if (firstLesson) {
                const scores = { easy: 0, medium: 0, hard: 0 };
                submissions.forEach((sub: any) => {
                    const lvl = sub.level?.toLowerCase();
                    if (['easy', 'medium', 'hard'].includes(lvl)) {
                        if (sub.score > scores[lvl as keyof typeof scores]) {
                            scores[lvl as keyof typeof scores] = sub.score;
                        }
                    }
                });
                setUserScores(scores);
            }
        } catch (subErr) {
            console.warn("Gagal load history nilai", subErr);
        }

      } catch (err: any) {
        console.error("Gagal load data kursus:", err);
        if (err.response && err.response.status === 404) {
            router.push('/dashboard/courses');
        }
      } finally {
        setIsLoading(false);
      }
    };

    if (user) {
        fetchData();
    }
  }, [courseId, user, router]);

  // --- LOGIC UNLOCK LEVEL (PERBAIKAN: INSTRUKTUR SELALU UNLOCKED) ---
  const isInstructor = user?.role === 'instructor';
  
  // Level Medium terbuka jika: User adalah Instruktur ATAU Skor Easy >= 70
  const isMediumUnlocked = isInstructor || userScores.easy >= 70;
  
  // Level Hard terbuka jika: User adalah Instruktur ATAU (Medium terbuka DAN Skor Medium >= 70)
  const isHardUnlocked = isInstructor || (isMediumUnlocked && userScores.medium >= 70);

  const handleLevelChange = (level: 'easy' | 'medium' | 'hard') => {
      if (level === 'medium' && !isMediumUnlocked) return;
      if (level === 'hard' && !isHardUnlocked) return;
      setActiveLevel(level);
  };

  const handleGenerateQuiz = async (type: 'pre_test' | 'quiz') => {
    if (!activeLesson || !course) return;
    
    // Validasi materi
    let contextToUse = activeLesson.adaptive_content 
        ? activeLesson.adaptive_content[activeLevel].content 
        : activeLesson.content_summary || "";

    if (!contextToUse || contextToUse.length < 50) {
        contextToUse = course.description || activeLesson.title;
    }

    setIsGenerating(true);
    try {
      const payload = {
        course_id: courseId,
        lesson_id: activeLesson.lesson_id,
        test_type: type,
        level: activeLevel, 
        topic: activeLesson.title,
        context: contextToUse.substring(0, 3500), 
        num_questions: 5, 
        num_multiple_choice: 3, 
        num_essay: 2, 
      };

      const response = await generateQuizApi(payload);
      
      if (response && response.test_id) {
          router.push(`/dashboard/quiz/${response.test_id}`);
      } else {
          router.push('/dashboard/quizzes');
      }

    } catch (error: any) {
      alert(`Gagal: ${error.response?.data?.detail || "Error"}`);
    } finally {
      setIsGenerating(false);
    }
  };

  if (isLoading) return <div className="min-h-screen flex items-center justify-center text-gray-500 bg-gray-50">Memuat Materi...</div>;
  if (!course || !activeLesson) return <div className="min-h-screen flex items-center justify-center bg-gray-50">Data tidak ditemukan.</div>;

  const currentContent = activeLesson.adaptive_content 
    ? activeLesson.adaptive_content[activeLevel] 
    : { title: activeLesson.title, summary: "Belum ada rangkuman.", content: activeLesson.content_summary || "" };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      
      {/* 1. COMPACT HEADER */}
      <div className="bg-white border-b sticky top-0 z-30 px-4 py-3 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3 overflow-hidden">
            <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600">
                <ChevronLeft size={20}/>
            </button>
            <div className="flex flex-col">
                <h1 className="text-base font-bold text-gray-800 truncate max-w-[200px] sm:max-w-md">{course.title}</h1>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                    <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-medium border border-blue-100">
                        Modul Adaptif
                    </span>
                    <span>•</span>
                    <span className="truncate max-w-[150px]">{activeLesson.title}</span>
                </div>
            </div>
        </div>

        {/* Dropdown Bab */}
        <select 
            className="form-select text-xs sm:text-sm border-gray-300 rounded-lg w-32 sm:w-48 shadow-sm focus:ring-2 focus:ring-blue-500 py-1.5"
            value={activeLesson.lesson_id}
            onChange={(e) => {
                const l = course.lessons.find(x => x.lesson_id === e.target.value);
                if (l) { setActiveLesson(l); setActiveLevel('easy'); }
            }}
        >
            {course.lessons.map(l => <option key={l.lesson_id} value={l.lesson_id}>{l.title}</option>)}
        </select>
      </div>

      <div className="flex-1 max-w-5xl w-full mx-auto px-4 py-6">
        
        {/* 2. TAB NAVIGASI LEVEL (Compact & Clean) */}
        <div className="bg-white p-1.5 rounded-xl border shadow-sm mb-6 flex gap-1 overflow-x-auto">
            {[
                { id: 'easy', label: 'Beginner', sub: 'Dasar', locked: false, score: userScores.easy },
                { id: 'medium', label: 'Intermediate', sub: 'Penerapan', locked: !isMediumUnlocked, score: userScores.medium },
                { id: 'hard', label: 'Advanced', sub: 'Analisis', locked: !isHardUnlocked, score: userScores.hard }
            ].map((lvl) => {
                const isActive = activeLevel === lvl.id;
                const isPassed = !isInstructor && lvl.score >= 70; // Cek lulus hanya untuk visual siswa
                
                return (
                    <button
                        key={lvl.id}
                        onClick={() => handleLevelChange(lvl.id as any)}
                        disabled={lvl.locked}
                        className={`
                            flex-1 min-w-[100px] py-2 px-3 rounded-lg flex flex-col items-center justify-center transition-all relative
                            ${isActive 
                                ? 'bg-blue-600 text-white shadow-md' 
                                : lvl.locked 
                                    ? 'bg-gray-50 text-gray-400 cursor-not-allowed' 
                                    : 'bg-white text-gray-600 hover:bg-gray-50 hover:text-blue-600'
                            }
                        `}
                    >
                        <div className="flex items-center gap-1.5 mb-0.5">
                            {lvl.locked ? <Lock size={14}/> : isPassed ? <CheckCircle size={14} className={isActive ? "text-white" : "text-emerald-500"}/> : null}
                            <span className="text-sm font-bold">{lvl.label}</span>
                        </div>
                        <span className={`text-[10px] ${isActive ? 'text-blue-100' : 'text-gray-400'}`}>
                            {lvl.locked ? 'Terkunci' : isPassed ? `Lulus (${lvl.score})` : lvl.sub}
                        </span>
                        
                        {isActive && <div className="absolute -bottom-2 w-2 h-2 bg-blue-600 rotate-45"></div>}
                    </button>
                )
            })}
        </div>

        {/* 3. KONTEN AREA */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col min-h-[60vh]">
            
            <div className="px-6 py-5 border-b bg-gray-50/50">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">{currentContent.title}</h2>
                <div className="flex items-start gap-3 text-sm text-gray-600 bg-white p-3 rounded-lg border border-gray-200">
                    <BookOpen size={18} className="mt-0.5 text-blue-500 flex-shrink-0" />
                    <p className="leading-snug">{currentContent.summary}</p>
                </div>
            </div>

            <div className="flex-1 p-6 sm:p-8 prose prose-slate prose-sm sm:prose-base max-w-none">
                <MarkdownRenderer content={currentContent.content} />
            </div>

            {/* 4. FOOTER AKSI */}
            <div className="p-4 sm:p-6 bg-white border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 sticky bottom-0 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                
                <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-50 px-3 py-1.5 rounded-full border">
                    <AlignLeft size={16} />
                    <span>Level: <span className="font-bold capitalize text-gray-700">{activeLevel}</span></span>
                </div>

                <div className="flex gap-3 w-full sm:w-auto">
                    {/* Jika Instruktur, Tampilkan Tombol Generate */}
                    {isInstructor ? (
                        <>
                            <button 
                                onClick={() => handleGenerateQuiz('pre_test')}
                                disabled={isGenerating}
                                className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg border border-gray-300 font-semibold text-gray-700 hover:bg-gray-50 text-sm"
                            >
                                {isGenerating ? '...' : '+ Pre-Test'}
                            </button>
                            <button 
                                onClick={() => handleGenerateQuiz('quiz')}
                                disabled={isGenerating}
                                className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg bg-gray-900 text-white font-bold hover:bg-gray-800 shadow-md text-sm"
                            >
                                {isGenerating ? 'Membuat...' : '+ Buat Kuis'}
                            </button>
                        </>
                    ) : (
                        // Jika Siswa, Tampilkan Tombol Mulai Kuis
                        <button 
                            onClick={() => router.push('/dashboard/quizzes')}
                            className={`
                                flex-1 sm:flex-none px-6 py-3 rounded-xl font-bold text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2
                                ${activeLevel === 'easy' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200' : ''}
                                ${activeLevel === 'medium' ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200' : ''}
                                ${activeLevel === 'hard' ? 'bg-purple-600 hover:bg-purple-700 shadow-purple-200' : ''}
                            `}
                        >
                            {(activeLevel === 'easy' && userScores.easy >= 70) || 
                             (activeLevel === 'medium' && userScores.medium >= 70) ||
                             (activeLevel === 'hard' && userScores.hard >= 70) 
                                ? <><RefreshCcw size={18}/> Ulangi Kuis</>
                                : <><PlayCircle size={20}/> Mulai Kuis {activeLevel}</>
                            }
                        </button>
                    )}
                </div>
            </div>

        </div>
      </div>
    </div>
  );
}
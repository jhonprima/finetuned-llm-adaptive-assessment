"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  FileQuestion, 
  PlayCircle, 
  Loader2, 
  BookOpen, 
  AlertCircle,
  FolderOpen,
  ChevronRight,
  Clock,
  BarChart
} from 'lucide-react';
import { getCoursesApi } from '../../../lib/api'; 

// Tipe Data
interface Quiz {
  id: string;
  topic: string;
  level: string;
  course_id?: string;
  lesson_id?: string;
  questions: any[];
  created_at?: string;
}

interface GroupedQuizzes {
  [courseId: string]: {
    courseTitle: string;
    quizzes: Quiz[];
  }
}

export default function StudentQuizPage() {
  const [groupedData, setGroupedData] = useState<GroupedQuizzes>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [quizzesRes, coursesData] = await Promise.all([
          fetch(`http://localhost:8000/api/v1/quizzes?t=${Date.now()}`),
          getCoursesApi()
        ]);

        if (quizzesRes.ok) {
          const quizList: Quiz[] = await quizzesRes.json();
          
          // --- LOGIKA PENGELOMPOKAN (GROUPING) ---
          const groups: GroupedQuizzes = {};

          quizList.forEach((quiz) => {
            // 1. Tentukan ID Modul (Fallback ke 'general' jika kosong)
            const cId = quiz.course_id || 'general';
            
            // 2. Jika grup belum ada, buat baru
            if (!groups[cId]) {
              // Cari Nama Modul dari API Courses
              const foundCourse = Array.isArray(coursesData) 
                ? coursesData.find((c: any) => c.course_id === cId) 
                : null;
              
              groups[cId] = {
                courseTitle: foundCourse ? foundCourse.title : (cId === 'general' ? 'Modul Umum' : 'Modul Eksternal'),
                quizzes: []
              };
            }

            // 3. Masukkan kuis ke grup yang sesuai
            groups[cId].quizzes.push(quiz);
          });

          setGroupedData(groups);
        }
      } catch (error) {
        console.error("Gagal memproses data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  // --- RENDER LOADING ---
  if (loading) {
    return (
        <div className="flex h-screen items-center justify-center bg-gray-50 flex-col gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-indigo-600" />
            <p className="text-gray-500 font-medium">Menyusun Bank Soal...</p>
        </div>
    );
  }

  // --- RENDER EMPTY STATE ---
  if (Object.keys(groupedData).length === 0) {
    return (
        <div className="p-10 flex flex-col items-center justify-center min-h-[60vh] text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <AlertCircle className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-bold text-gray-700">Belum Ada Evaluasi</h3>
            <p className="text-gray-500 mt-2">Dosen belum menerbitkan kuis untuk modul apapun.</p>
        </div>
    );
  }

  // --- RENDER UTAMA ---
  return (
    <div className="p-6 max-w-7xl mx-auto min-h-screen bg-gray-50/50 pb-20">
      
      {/* PAGE HEADER */}
      <div className="mb-8">
         <h1 className="text-3xl font-extrabold text-gray-800 flex items-center gap-3">
           <BookOpen className="w-8 h-8 text-indigo-600" />
           Bank Soal & Evaluasi
         </h1>
         <p className="text-gray-500 mt-2 text-sm max-w-2xl">
           Pilih modul materi di bawah ini untuk melihat daftar kuis, ujian, dan latihan yang tersedia.
         </p>
      </div>
      
      {/* GRID MODUL (PARENT) */}
      <div className="space-y-8">
        {Object.entries(groupedData).map(([courseId, group]) => (
            <div key={courseId} className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                
                {/* HEADER MODUL (PARENT CARD HEADER) */}
                <div className="bg-gray-50/80 p-5 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 shadow-sm">
                            <FolderOpen size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-800">{group.courseTitle}</h2>
                            <p className="text-xs text-gray-500 flex items-center gap-2 mt-1">
                                <span className="bg-white border border-gray-200 px-2 py-0.5 rounded-md font-mono text-[10px]">
                                    ID: {courseId}
                                </span>
                                <span>• {group.quizzes.length} Item Evaluasi</span>
                            </p>
                        </div>
                    </div>
                </div>

                {/* DAFTAR KUIS (CHILDREN LIST) */}
                <div className="divide-y divide-gray-100">
                    {group.quizzes.map((quiz) => (
                        <div key={quiz.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-indigo-50/30 transition-colors group">
                            
                            {/* KIRI: INFO KUIS */}
                            <div className="flex items-start gap-4">
                                <div className={`mt-1 w-2 h-2 rounded-full ${
                                    quiz.level === 'hard' ? 'bg-red-500' :
                                    quiz.level === 'medium' ? 'bg-yellow-500' :
                                    'bg-green-500'
                                }`}></div>
                                
                                <div>
                                    <h3 className="font-bold text-gray-700 text-base group-hover:text-indigo-700 transition-colors">
                                        {quiz.topic || "Latihan Tanpa Judul"}
                                    </h3>
                                    
                                    <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-gray-500">
                                        <span className={`px-2 py-0.5 rounded font-bold border ${
                                            quiz.level === 'hard' ? 'bg-red-50 text-red-700 border-red-100' :
                                            quiz.level === 'medium' ? 'bg-yellow-50 text-yellow-700 border-yellow-100' :
                                            'bg-green-50 text-green-700 border-green-100'
                                        }`}>
                                            {quiz.level.toUpperCase()}
                                        </span>
                                        
                                        <span className="flex items-center gap-1">
                                            <FileQuestion size={14} className="text-gray-400"/>
                                            {quiz.questions?.length || 0} Soal
                                        </span>

                                        {quiz.lesson_id && (
                                            <span className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded text-gray-600">
                                                <BarChart size={12}/> {quiz.lesson_id}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* KANAN: TOMBOL */}
                            <div>
                                        <Link 
    href={`/dashboard/quiz/${quiz.id}`} 
    // ... className tetap sama, jangan diubah
    className="flex items-center gap-2 px-5 py-2.5 bg-white border border-indigo-200 text-indigo-600 font-bold text-sm rounded-xl hover:bg-indigo-600 hover:text-white hover:border-transparent transition-all shadow-sm active:scale-95 w-full md:w-auto justify-center"
>
    Kerjakan
    <ChevronRight size={16} />
</Link>
                            </div>

                        </div>
                    ))}
                </div>
                
            </div>
        ))}
      </div>
    </div>
  );
}
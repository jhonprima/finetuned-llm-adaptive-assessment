"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  FileQuestion, 
  Edit, 
  Loader2, 
  BookOpen, 
  FolderOpen, 
  Plus, 
  Trash2,
  AlertCircle
} from 'lucide-react';
import { getCoursesApi } from '../../../lib/api'; 

// Tipe Data
interface Quiz {
  id: string;
  topic: string;
  level: string;
  course_id?: string;
  questions: any[];
}

interface GroupedQuizzes {
  [courseId: string]: {
    courseTitle: string;
    quizzes: Quiz[];
  }
}

export default function QuestionBankPage() {
  const [groupedData, setGroupedData] = useState<GroupedQuizzes>({});
  const [loading, setLoading] = useState(true);

  // Fungsi Fetch & Grouping
  async function fetchAndGroupData() {
    setLoading(true);
    try {
      // Ambil data Kuis & Kursus secara paralel
      const [quizzesRes, coursesData] = await Promise.all([
        fetch(`http://localhost:8000/api/v1/quizzes?t=${Date.now()}`, { cache: 'no-store' }),
        getCoursesApi()
      ]);

      if (quizzesRes.ok) {
        const quizList: Quiz[] = await quizzesRes.json();
        
        // LOGIKA PENGELOMPOKAN
        const groups: GroupedQuizzes = {};

        quizList.forEach((quiz) => {
          const cId = quiz.course_id || 'general';
          
          if (!groups[cId]) {
            // Cari Nama Modul
            const foundCourse = Array.isArray(coursesData) 
              ? coursesData.find((c: any) => c.course_id === cId) 
              : null;
            
            groups[cId] = {
              courseTitle: foundCourse ? foundCourse.title : (cId === 'general' ? 'Modul Umum' : 'Modul Eksternal'),
              quizzes: []
            };
          }
          groups[cId].quizzes.push(quiz);
        });

        setGroupedData(groups);
      }
    } catch (error) {
      console.error("Gagal memuat data:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAndGroupData();
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto min-h-screen bg-gray-50/50 pb-20">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
           <h1 className="text-3xl font-extrabold text-gray-800 flex items-center gap-3">
             <FileQuestion className="w-8 h-8 text-blue-600" />
             Manajemen Bank Soal
           </h1>
           <p className="text-gray-500 mt-2 text-sm">
             Kelola, edit, dan atur kuis berdasarkan modul materi pembelajaran.
           </p>
        </div>
        <button 
            onClick={fetchAndGroupData} 
            className="flex items-center gap-2 px-4 py-2 text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition shadow-sm font-medium text-sm"
        >
            Refresh Data
        </button>
      </div>
      
      {loading ? (
        <div className="flex justify-center py-20 flex-col items-center gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
            <span className="text-gray-400 font-medium">Memuat Bank Soal...</span>
        </div>
      ) : Object.keys(groupedData).length === 0 ? (
        // EMPTY STATE
        <div className="p-16 text-center flex flex-col items-center bg-white rounded-2xl border border-dashed border-gray-300">
            <AlertCircle size={48} className="text-gray-300 mb-4" />
            <h3 className="text-lg font-bold text-gray-600">Bank Soal Kosong</h3>
            <p className="text-gray-400 mb-6">Belum ada kuis yang dibuat.</p>
        </div>
      ) : (
        // GRID DATA (GROUPED)
        <div className="space-y-8">
            {Object.entries(groupedData).map(([courseId, group]) => (
                <div key={courseId} className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-500">
                    
                    {/* HEADER PARENT (MODUL) */}
                    <div className="bg-gray-50/80 p-5 border-b border-gray-100 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600 shadow-sm">
                                <FolderOpen size={24} />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-gray-800">{group.courseTitle}</h2>
                                <div className="flex items-center gap-3 mt-1">
                                    <span className="text-xs text-gray-500 font-mono bg-white px-2 py-0.5 rounded border border-gray-200">
                                        {courseId}
                                    </span>
                                    <span className="text-xs text-gray-500 font-medium flex items-center gap-1">
                                        <div className="w-1.5 h-1.5 rounded-full bg-blue-400"></div>
                                        {group.quizzes.length} Set Soal
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* LIST CHILDREN (KUIS) */}
                    <div className="divide-y divide-gray-100">
                        {group.quizzes.map((quiz) => (
                            <div key={quiz.id} className="p-5 flex items-center justify-between hover:bg-blue-50/30 transition-colors group">
                                <div className="flex items-center gap-5">
                                    {/* Difficulty Badge */}
                                    <div className={`w-2 h-12 rounded-full ${
                                        quiz.level === 'hard' ? 'bg-red-500' : 
                                        quiz.level === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                                    }`}></div>

                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className="font-bold text-gray-800 text-base group-hover:text-blue-600 transition-colors">
                                                {quiz.topic || "Topik Tanpa Judul"}
                                            </h3>
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                                                quiz.level === 'hard' ? 'bg-red-50 text-red-700 border-red-100' : 
                                                quiz.level === 'medium' ? 'bg-yellow-50 text-yellow-700 border-yellow-100' : 'bg-green-50 text-green-700 border-green-100'
                                            }`}>
                                                {quiz.level}
                                            </span>
                                        </div>
                                        
                                        <div className="flex items-center gap-4 text-xs text-gray-500">
                                            <span className="flex items-center gap-1">
                                                <FileQuestion size={14} className="text-gray-400" />
                                                {quiz.questions?.length || 0} Pertanyaan
                                            </span>
                                            <span className="flex items-center gap-1 font-mono text-gray-400">
                                                ID: {quiz.id.substring(0, 8)}...
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <Link 
                                    href={`/dashboard/question-bank/${quiz.id}`}
                                    className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition shadow-md hover:shadow-lg active:scale-95"
                                >
                                    <Edit size={16} /> Edit Soal
                                </Link>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
      )}
    </div>
  );
}
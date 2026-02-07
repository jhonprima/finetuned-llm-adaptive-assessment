"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Loader2, ServerCrash, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

// ✅ IMPORT PENTING: Naik 1 level (../) untuk ambil QuizEditor dari folder question-bank
import QuizEditor from '../QuizEditor'; 

export default function EditQuizPage() {
  const params = useParams();
  const quizId = params?.quizId as string; 

  const [quizData, setQuizData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!quizId) return;

    async function fetchData() {
      try {
        console.log("🚀 Fetching Quiz:", quizId);
        // Fetch dengan timestamp untuk hindari cache
        const res = await fetch(`http://localhost:8000/api/v1/quizzes/${quizId}?t=${Date.now()}`, {
            cache: 'no-store'
        });
        
        if (!res.ok) throw new Error(`Backend Error: ${res.status}`);

        const data = await res.json();
        console.log("✅ Data Masuk:", data);
        setQuizData(data);
      } catch (err: any) {
        console.error("❌ Error Fetch:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [quizId]);

  if (loading) return (
    <div className="h-screen flex flex-col items-center justify-center gap-3 bg-gray-50">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600"/>
        <p className="text-gray-500 font-medium">Memuat Editor Soal...</p>
    </div>
  );

  if (error) return (
      <div className="p-10 flex flex-col items-center justify-center h-screen bg-gray-50">
          <div className="bg-white p-8 rounded-2xl shadow-lg text-center max-w-md border border-red-100">
            <ServerCrash className="w-16 h-16 mx-auto mb-4 text-red-500"/>
            <h2 className="text-xl font-bold text-gray-800 mb-2">Gagal Memuat Soal</h2>
            <p className="text-gray-500 text-sm mb-6">{error}</p>
            <Link href="/dashboard/question-bank" className="px-6 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg font-bold text-gray-700 transition">
                Kembali
            </Link>
          </div>
      </div>
  );

  const questionsList = quizData?.questions || [];

  return (
    <div className="min-h-screen bg-gray-50">
        {/* Banner Peringatan jika data kosong */}
        {questionsList.length === 0 && (
           <div className="bg-yellow-50 text-yellow-800 p-3 text-center text-xs font-bold border-b border-yellow-100 flex justify-center gap-2">
              <AlertTriangle size={14}/> 
              Data soal kosong dari Backend. Silakan tambah manual di bawah.
           </div>
        )}

        <QuizEditor 
            quizId={quizId} 
            initialData={questionsList} 
        />
    </div>
  );
}
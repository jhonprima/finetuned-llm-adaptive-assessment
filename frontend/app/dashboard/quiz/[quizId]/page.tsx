"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '../../../../lib/api'; 
// Mengimpor useAuth agar bisa mengambil nama user yang sedang login
import { useAuth } from '../../../../hooks/useAuth'; 

import { 
  Clock, CheckCircle, AlertCircle, Save, ArrowLeft, 
  BrainCircuit, ChevronRight, ChevronLeft, HelpCircle,
  CheckSquare, XCircle, RefreshCcw, Loader2
} from 'lucide-react';

// --- TIPE DATA ---
interface Question {
  question_text: string;
  type: string;
  options?: { [key: string]: string };
  explanation?: string;
}

interface TestDetail {
  id: string;
  topic: string;
  level: string;
  questions: Question[];
  course_id?: string;
}

interface SubmissionResult {
  score: number;
  message: string;
  detailed_results?: any[];
}

export default function TakeQuizPage() {
  const params = useParams();
  const router = useRouter();
  
  // Mengambil data user yang sedang login
  const { user } = useAuth();

  const quizId = (params?.quizId || params?.testId) as string;

  const [test, setTest] = useState<TestDetail | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // 1. FETCH SOAL DARI BACKEND
  useEffect(() => {
    if (!quizId) return;
    const fetchTest = async () => {
      try {
        const res = await api.get(`/quizzes/${quizId}`);
        setTest(res.data);
      } catch (error) {
        console.error("Gagal load kuis", error);
        alert("Gagal memuat soal. Pastikan Backend berjalan.");
        router.back();
      } finally {
        setLoading(false);
      }
    };
    fetchTest();
  }, [quizId, router]);

  // Handle Input Jawaban
  const handleAnswerChange = (qText: string, value: string) => {
    setAnswers(prev => ({ ...prev, [qText]: value }));
  };

  const handleNext = () => {
    if (!test) return;
    if (currentQIdx < test.questions.length - 1) {
      setCurrentQIdx(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentQIdx > 0) {
      setCurrentQIdx(prev => prev - 1);
    }
  };

  // --- PERBAIKAN UTAMA DI SINI (Fix Error 422) ---
  const processSubmit = async () => {
    setSubmitting(true);
    setShowConfirmModal(false);
    try {
      // Payload lengkap sesuai permintaan Backend (Pydantic)
      const payload = {
        answers: answers,
        // Gunakan nama user dari Auth, atau fallback ke "Mahasiswa" jika belum load
        student_name: user?.name || "Mahasiswa", 
      };

      console.log("🚀 Mengirim Jawaban:", payload); // Debugging

      const res = await api.post(`/quizzes/${quizId}/submit`, payload);
      setResult(res.data);
    } catch (e: any) { 
      console.error("Gagal Submit:", e);
      // Menampilkan pesan error spesifik jika ada detail dari backend
      const errorDetail = e.response?.data?.detail 
        ? JSON.stringify(e.response.data.detail) 
        : "Gagal mengirim jawaban. Cek koneksi internet.";
      alert(`Error: ${errorDetail}`); 
    } finally { 
      setSubmitting(false); 
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-blue-600"/></div>;
  if (!test) return <div className="p-10 text-center">Data kuis tidak ditemukan.</div>;

  // --- TAMPILAN HASIL (RESULT) ---
  if (result) {
    const isPassed = result.score >= 70;
    const details = result.detailed_results || [];

    return (
      <div className="min-h-screen bg-gray-50 py-10 px-4">
        <div className="max-w-3xl mx-auto">
            <div className="bg-white rounded-2xl shadow-sm border p-8 text-center mb-6">
                <div className={`inline-flex p-4 rounded-full mb-4 ${isPassed ? 'bg-emerald-50 text-emerald-500' : 'bg-red-50 text-red-500'}`}>
                    {isPassed ? <CheckCircle size={56}/> : <AlertCircle size={56}/>}
                </div>
                <h2 className="text-5xl font-bold text-gray-900 mb-2">{result.score}</h2>
                <p className={`font-bold text-lg uppercase tracking-wide mb-6 ${isPassed ? 'text-emerald-600' : 'text-red-600'}`}>
                    {isPassed ? "LULUS" : "BELUM LULUS"}
                </p>
                <button onClick={() => router.push('/dashboard/question-bank')} className="px-6 py-2 border rounded-xl hover:bg-gray-50 font-bold text-gray-700">
                    Kembali ke Menu
                </button>
            </div>

            <div className="space-y-4">
                <h3 className="text-lg font-bold flex items-center gap-2"><BrainCircuit className="text-blue-600"/> Pembahasan AI</h3>
                {details.map((res: any, idx: number) => (
                    <div key={idx} className={`bg-white p-5 rounded-xl border ${res.is_correct ? 'border-emerald-100' : 'border-red-100'}`}>
                        <div className="flex justify-between mb-3">
                            <h4 className="font-medium text-gray-800">{res.question_text}</h4>
                            <span className={`text-xs font-bold px-2 py-1 rounded ${res.is_correct ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                {res.points_earned} Poin
                            </span>
                        </div>
                        <div className="text-sm space-y-2">
                            <p className="text-gray-600">Jawaban Kamu: <span className="font-bold">{res.user_answer || "-"}</span></p>
                            <p className="bg-blue-50 p-3 rounded text-blue-800 text-xs leading-relaxed">
                                💡 <b>Penjelasan:</b> {res.feedback}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
      </div>
    );
  }

  // --- TAMPILAN PENGERJAAN ---
  const activeQ = test.questions[currentQIdx];
  const isLast = currentQIdx === test.questions.length - 1;
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="h-[calc(100vh-64px)] bg-gray-50 flex items-center justify-center p-2 sm:p-4 relative">
      
      {/* MODAL KONFIRMASI */}
      {showConfirmModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 text-center">
                  <HelpCircle size={40} className="mx-auto text-blue-500 mb-4"/>
                  <h3 className="text-xl font-bold mb-2">Kumpulkan Jawaban?</h3>
                  <p className="text-gray-500 text-sm mb-6">Sudah dijawab: <b>{answeredCount}</b> / {test.questions.length}</p>
                  <div className="flex gap-3">
                      <button onClick={() => setShowConfirmModal(false)} className="flex-1 py-2 border rounded-xl font-bold text-gray-600">Batal</button>
                      <button onClick={processSubmit} className="flex-1 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700">Ya, Kumpulkan</button>
                  </div>
              </div>
          </div>
      )}

      {/* CONTAINER SOAL */}
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-lg border border-gray-200 flex flex-col h-full max-h-[600px] overflow-hidden">
        
        {/* Header */}
        <div className="border-b px-6 py-4 flex justify-between items-center bg-white">
            <div>
                <h1 className="font-bold text-gray-800 text-lg truncate max-w-xs">{test.topic || "Kuis"}</h1>
                <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">{test.level}</p>
            </div>
            <div className="flex items-center gap-2 bg-blue-50 px-3 py-1 rounded-lg text-blue-700 text-xs font-bold">
                <Clock size={14}/> <span>Timer</span>
            </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-100 h-1.5">
            <div className="bg-blue-600 h-1.5 transition-all duration-300" style={{ width: `${((currentQIdx + 1) / test.questions.length) * 100}%` }}></div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8">
            <h2 className="text-lg font-medium text-gray-800 leading-relaxed mb-6">
                <span className="font-bold text-blue-600 mr-2">{currentQIdx + 1}.</span>
                {activeQ.question_text}
            </h2>

            <div>
                {activeQ.type === 'multiple_choice' && activeQ.options ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {Object.entries(activeQ.options).map(([key, value]) => {
                            const isSelected = answers[activeQ.question_text] === key;
                            return (
                                <label key={key} className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-3 ${isSelected ? 'border-blue-600 bg-blue-50' : 'border-gray-100 hover:bg-gray-50'}`}>
                                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${isSelected ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-300'}`}>
                                        {isSelected && <div className="w-2 h-2 bg-white rounded-full"></div>}
                                    </div>
                                    <div className="flex-1">
                                        <span className="font-bold text-gray-500 mr-2">{key}.</span>
                                        <span className={isSelected ? 'font-bold text-blue-900' : 'text-gray-700'}>{value}</span>
                                    </div>
                                    <input 
                                        type="radio" 
                                        name={activeQ.question_text} 
                                        value={key}
                                        checked={isSelected}
                                        onChange={() => handleAnswerChange(activeQ.question_text, key)}
                                        className="hidden"
                                    />
                                </label>
                            );
                        })}
                    </div>
                ) : (
                    <textarea 
                        rows={6}
                        className="w-full border-2 border-gray-200 rounded-xl p-4 focus:border-blue-500 outline-none resize-none"
                        placeholder="Ketik jawaban esai Anda..."
                        value={answers[activeQ.question_text] || ''}
                        onChange={(e) => handleAnswerChange(activeQ.question_text, e.target.value)}
                    />
                )}
            </div>
        </div>

        {/* Footer Navigation */}
        <div className="border-t p-4 flex justify-between bg-gray-50">
            <button onClick={handlePrev} disabled={currentQIdx === 0} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold ${currentQIdx === 0 ? 'text-gray-300' : 'text-gray-600 hover:bg-gray-200'}`}>
                <ChevronLeft size={18}/> Prev
            </button>
            
            {isLast ? (
                <button onClick={() => setShowConfirmModal(true)} className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2">
                    Kumpulkan <Save size={18}/>
                </button>
            ) : (
                <button onClick={handleNext} className="bg-gray-900 text-white px-6 py-2 rounded-lg font-bold hover:bg-gray-800 flex items-center gap-2">
                    Next <ChevronRight size={18}/>
                </button>
            )}
        </div>

      </div>
    </div>
  );
}
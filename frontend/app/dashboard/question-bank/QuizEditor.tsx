"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Plus, Trash2, ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react'; 

// --- TIPE DATA ---
interface Question {
  question_text: string;
  type: string; 
  options?: { [key: string]: string };
  correct_answer: string[];
  explanation: string;
}

interface QuizEditorProps {
  quizId: string;
  initialData: Question[];
}

export default function QuizEditor({ quizId, initialData }: QuizEditorProps) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();

  // 1. DETEKSI DATA MASUK
  useEffect(() => {
    if (initialData && initialData.length > 0) {
      console.log("📥 Editor menerima data:", initialData);

      const normalizedData = initialData.map((q: any) => ({
        ...q,
        question_text: q.question_text || q.question || q.soal || "",
        options: q.options || { A: "", B: "", C: "", D: "" },
        correct_answer: q.correct_answer || [],
        type: q.type || 'multiple_choice'
      }));

      setQuestions(normalizedData);
    }
  }, [initialData]); 

  // 2. Handle Perubahan Teks
  const handleQuestionChange = (index: number, field: keyof Question, value: any) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], [field]: value };
    setQuestions(updated);
  };

  // 3. Handle Perubahan Opsi
  const handleOptionChange = (qIndex: number, key: string, value: string) => {
    const updated = [...questions];
    if (!updated[qIndex].options) updated[qIndex].options = {};
    updated[qIndex].options = { ...updated[qIndex].options, [key]: value };
    setQuestions(updated);
  };

  // 4. Handle Simpan (Sanitasi Data)
  const handleSave = async () => {
    setIsSaving(true);
    try {
      const cleanQuestions = questions.map(q => ({
        question_text: q.question_text,
        type: q.type,
        options: q.options,
        correct_answer: q.correct_answer,
        explanation: q.explanation || ""
      }));

      const res = await fetch(`http://localhost:8000/api/v1/quizzes/${quizId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions: cleanQuestions }),
      });

      if (res.ok) {
        alert("✅ Berhasil Disimpan!");
        router.refresh();
      } else {
        const err = await res.json();
        alert("❌ Gagal: " + (err.detail || "Error server"));
      }
    } catch (error) {
      alert("❌ Gagal koneksi server");
    }
    setIsSaving(false);
  };

  // 5. Tambah Soal
  const addNewQuestion = () => {
    setQuestions([
      ...questions,
      {
        question_text: "Pertanyaan baru...",
        type: "multiple_choice", 
        options: { A: "", B: "", C: "", D: "" },
        correct_answer: ["A"],
        explanation: ""
      }
    ]);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 min-h-screen pb-20">
      <div className="sticky top-0 z-10 bg-white border-b px-6 py-4 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-3">
            <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-full"><ArrowLeft size={20} /></button>
            <h2 className="text-xl font-bold text-gray-800">Editor Soal</h2>
        </div>
        <div className="flex gap-3">
            <button onClick={addNewQuestion} className="flex items-center gap-2 px-4 py-2 text-blue-600 bg-blue-50 rounded-lg font-bold"><Plus size={16}/> Tambah</button>
            <button onClick={handleSave} disabled={isSaving} className="flex items-center gap-2 px-6 py-2 text-white bg-blue-600 rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50">
                <Save size={16}/> {isSaving ? "Menyimpan..." : "Simpan"}
            </button>
        </div>
      </div>

      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        {questions.length === 0 && <div className="text-center p-10 text-gray-500">Belum ada soal.</div>}
        
        {questions.map((q, index) => (
          <div key={index} className="p-6 border rounded-xl bg-gray-50 hover:bg-white hover:shadow-md transition">
            <div className="flex justify-between mb-4">
                <span className="font-bold bg-blue-100 text-blue-800 px-3 py-1 rounded">Soal {index + 1}</span>
                <button onClick={() => { if(confirm("Hapus?")) setQuestions(questions.filter((_, i) => i !== index)) }} className="text-red-400 hover:text-red-600"><Trash2 size={18}/></button>
            </div>
            <textarea className="w-full p-3 border rounded-lg mb-4" rows={3} value={q.question_text} onChange={(e) => handleQuestionChange(index, 'question_text', e.target.value)} />
            
            {q.type === 'multiple_choice' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                {['A', 'B', 'C', 'D'].map((opt) => (
                  <div key={opt} className={`flex items-center gap-2 p-2 border rounded ${q.correct_answer.includes(opt) ? 'bg-green-50 border-green-500' : 'bg-white'}`}>
                    <button onClick={() => handleQuestionChange(index, 'correct_answer', [opt])} className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${q.correct_answer.includes(opt) ? 'bg-green-500 text-white' : 'bg-gray-200'}`}>{opt}</button>
                    <input type="text" className="flex-1 bg-transparent outline-none" value={q.options?.[opt] || ''} onChange={(e) => handleOptionChange(index, opt, e.target.value)} placeholder={`Pilihan ${opt}`} />
                  </div>
                ))}
              </div>
            )}
            <textarea className="w-full p-3 border rounded-lg bg-blue-50/50 text-sm" rows={2} placeholder="Penjelasan..." value={q.explanation || ""} onChange={(e) => handleQuestionChange(index, 'explanation', e.target.value)} />
          </div>
        ))}
      </div>
    </div>
  );
}
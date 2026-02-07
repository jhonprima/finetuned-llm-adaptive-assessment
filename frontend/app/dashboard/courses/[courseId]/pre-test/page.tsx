"use client";

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { CheckCircle, XCircle, Clock, BookOpen, AlertCircle } from 'lucide-react';

// Import API dan Types
import { getPretestByCourseApi, submitAssessmentApi } from '../../../../../lib/api'; 
import { useAuth } from '../../../../../hooks/useAuth';


interface Option {
  value: string;
  label: string;
}

interface Question {
  id: string;
  type: string;
  question: string;
  // Ubah tipe data options agar lebih fleksibel, namun di-handle di render
  options?: Option[] | any; 
  points?: number;
}

interface TestDetail {
  test_id: string;
  test_type: string;
  title: string;
  questions: Question[];
  level?: string;
}

interface SubmitResult {
  submission_id: string;
  score: number;
  level?: string;
  feedback?: string;
  message: string;
}

export default function PreTestPage() {
  const router = useRouter();
  const params = useParams();
  const { user, isClient } = useAuth();
  
  const courseId = params?.courseId as string;

  // State Management
  const [testDetail, setTestDetail] = useState<TestDetail | null>(null);
  const [isLoadingTest, setIsLoadingTest] = useState(true);
  const [testError, setTestError] = useState<string | null>(null);
  
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isStarted, setIsStarted] = useState(false);

  // Fetch Pre-Test dari Backend
  useEffect(() => {
    const fetchPreTest = async () => {
      if (!courseId) {
        setTestError("Course ID tidak ditemukan.");
        setIsLoadingTest(false);
        return;
      }
      
      setIsLoadingTest(true);
      setTestError(null);
      
      try {
        console.log(`🔍 Mencari pre-test untuk course: ${courseId}`);
        
        // GUNAKAN ENDPOINT BARU
        const response = await getPretestByCourseApi(courseId);
        
        console.log("✅ Pre-test berhasil dimuat:", response);
        setTestDetail(response);
        
      } catch (err: any) {
        console.error("❌ Error fetching pre-test:", err);
        
        // Set error message yang lebih informatif
        if (err.message) {
          setTestError(err.message);
        } else {
          setTestError("Gagal memuat pre-test. Silakan coba lagi.");
        }
      } finally {
        setIsLoadingTest(false);
      }
    };

    if (isClient && user && courseId) {
      fetchPreTest();
    }
  }, [isClient, user, courseId]);

  // Timer untuk tracking waktu
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isStarted && !result && testDetail) {
      interval = setInterval(() => {
        setTimeElapsed(prev => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isStarted, result, testDetail]);

  // Format waktu
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Handler perubahan jawaban
  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  // Hitung progress
  const answeredCount = Object.keys(answers).length;
  const totalQuestions = testDetail?.questions?.length || 0;
  const progressPercentage = totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;

  // Handler submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testDetail) return;
    
    setLoading(true);
    setError(null);

    // Validasi
    if (answeredCount < totalQuestions) {
      setError(`Anda baru menjawab ${answeredCount} dari ${totalQuestions} soal. Harap jawab semua pertanyaan.`);
      setLoading(false);
      return;
    }

    try {
      const submissionData = {
        test_id: testDetail.test_id,
        answers: answers
      };

      console.log("📤 Mengirim jawaban pre-test:", submissionData);
      const resultData: SubmitResult = await submitAssessmentApi(submissionData);
      
      console.log("✅ Pre-Test berhasil disubmit!", resultData);
      setResult(resultData);
    } catch (err: any) {
      console.error("❌ Error submit pre-test:", err);
      const errorMessage = err.response?.data?.detail || err.message || 'Gagal mengirim assessment.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Loading state
  if (!isClient || isLoadingTest) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="text-center">
          <div className="spinner-border text-primary mb-3" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="text-muted">Memuat Pre-Test...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (testError || !testDetail) {
    return (
      <div className="container mt-5" style={{ maxWidth: '700px' }}>
        <div className="card shadow-sm border-0">
          <div className="card-body p-5 text-center">
            <XCircle size={64} className="text-danger mb-4" />
            <h3 className="mb-3">Pre-Test Tidak Tersedia</h3>
            <div className="alert alert-danger text-start">
              <AlertCircle size={20} className="me-2" />
              <strong>Error:</strong> {testError || "Pre-Test tidak ditemukan"}
            </div>
            <p className="text-muted mb-4">
              Kemungkinan penyebab:
            </p>
            <ul className="text-start text-muted mb-4">
              <li>Pre-test belum dibuat oleh instruktur</li>
              <li>Course ID tidak valid</li>
              <li>Koneksi ke server bermasalah</li>
            </ul>
            <button 
              className="btn btn-primary me-2"
              onClick={() => window.location.reload()}
            >
              Coba Lagi
            </button>
            <button 
              className="btn btn-secondary"
              onClick={() => router.push(`/dashboard/courses/${courseId}`)}
            >
              Kembali ke Course
            </button>
          </div>
        </div>
      </div>
    );
  }

  // TAMPILAN HASIL
  if (result) {
    let levelBadgeColor = 'bg-success';
    if (result.level === 'Novice') levelBadgeColor = 'bg-info';
    if (result.level === 'Beginner') levelBadgeColor = 'bg-primary';
    if (result.level === 'Intermediate') levelBadgeColor = 'bg-warning';
    if (result.level === 'Advanced') levelBadgeColor = 'bg-danger';

    return (
      <div className="container mt-4" style={{ maxWidth: '800px' }}>
        <div className="text-center mb-4">
          <CheckCircle size={64} className="text-success mb-3" />
          <h1 className="display-5">Pre-Test Selesai!</h1>
          <p className="text-muted">{result.message}</p>
        </div>

        <div className="card shadow-lg border-0">
          <div className="card-body p-4">
            <div className="text-center mb-4">
              <div className="display-1 fw-bold text-primary mb-2">
                {result.score.toFixed(0)}
                <span className="fs-3 text-muted">/100</span>
              </div>
              {result.level && (
                <span className={`badge ${levelBadgeColor} fs-5 px-4 py-2`}>
                  Level: {result.level}
                </span>
              )}
            </div>

            <hr className="my-4" />

            <div className="row text-center mb-4">
              <div className="col-md-6">
                <div className="border rounded p-3">
                  <Clock size={32} className="text-muted mb-2" />
                  <div className="fw-bold">{formatTime(timeElapsed)}</div>
                  <small className="text-muted">Waktu Pengerjaan</small>
                </div>
              </div>
              <div className="col-md-6">
                <div className="border rounded p-3">
                  <CheckCircle size={32} className="text-success mb-2" />
                  <div className="fw-bold">{totalQuestions}</div>
                  <small className="text-muted">Soal Dijawab</small>
                </div>
              </div>
            </div>

            {result.feedback && (
              <div className="alert alert-light border">
                <h5 className="alert-heading">
                  <BookOpen size={20} className="me-2" />
                  Feedback
                </h5>
                <p className="mb-0">{result.feedback}</p>
              </div>
            )}

            <div className="d-grid gap-2 mt-4">
              <button 
                className="btn btn-primary btn-lg"
                onClick={() => router.push(`/dashboard/courses/${courseId}`)} 
              >
                <BookOpen size={20} className="me-2" />
                Lanjutkan ke Materi Pembelajaran
              </button>
              <button 
                className="btn btn-outline-secondary"
                onClick={() => router.push('/dashboard')} 
              >
                Kembali ke Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Welcome screen
  if (!isStarted) {
    return (
      <div className="container mt-5" style={{ maxWidth: '700px' }}>
        <div className="card shadow-lg border-0">
          <div className="card-body p-5 text-center">
            <BookOpen size={64} className="text-primary mb-4" />
            <h1 className="display-5 mb-3">Pre-Test Assessment</h1>
            <h4 className="text-muted mb-4">{testDetail.title}</h4>
            
            <div className="alert alert-info text-start">
              <h5 className="alert-heading">📋 Petunjuk Pengerjaan:</h5>
              <ul className="mb-0">
                <li>Terdapat <strong>{totalQuestions} soal</strong></li>
                <li>Jawab semua soal dengan jujur sesuai kemampuan Anda</li>
                <li>Hasil pre-test akan menentukan level pembelajaran Anda</li>
                <li>Tidak ada batasan waktu, kerjakan dengan tenang</li>
                <li>Anda dapat mengubah jawaban sebelum submit</li>
              </ul>
            </div>

            <button 
              className="btn btn-primary btn-lg px-5 mt-4"
              onClick={() => setIsStarted(true)}
            >
              <CheckCircle size={20} className="me-2" />
              Mulai Pre-Test
            </button>
            
            <div className="mt-3">
              <button 
                className="btn btn-link text-muted"
                onClick={() => router.push(`/dashboard/courses/${courseId}`)}
              >
                Kembali ke Course
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Quiz Form
  return (
    <div className="container mt-4" style={{ maxWidth: '900px' }}>
      {/* Header dengan Progress */}
      <div className="card shadow-sm border-0 mb-4 sticky-top" style={{ top: '10px', zIndex: 100 }}>
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <div>
              <h5 className="mb-0">{testDetail.title}</h5>
              <small className="text-muted">
                <Clock size={16} className="me-1" />
                {formatTime(timeElapsed)}
              </small>
            </div>
            <div className="text-end">
              <div className="fw-bold text-primary">
                {answeredCount} / {totalQuestions}
              </div>
              <small className="text-muted">Soal Terjawab</small>
            </div>
          </div>
          
          <div className="progress" style={{ height: '8px' }}>
            <div 
              className="progress-bar bg-success" 
              role="progressbar" 
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          <XCircle size={20} className="me-2" />
          {error}
          <button 
            type="button" 
            className="btn-close" 
            onClick={() => setError(null)}
          />
        </div>
      )}

      {/* Questions Form */}
      <form onSubmit={handleSubmit}>
        {testDetail.questions.map((q, index) => {
          const isAnswered = !!answers[q.id];
          
          return (
            <div key={q.id} className="card mb-4 shadow-sm border-0">
              <div className="card-body p-4">
                <div className="d-flex align-items-start mb-3">
                  <span 
                    className={`badge me-3 ${isAnswered ? 'bg-success' : 'bg-secondary'}`}
                    style={{ fontSize: '1rem', minWidth: '40px' }}
                  >
                    {index + 1}
                  </span>
                  <h5 className="card-title mb-0 flex-grow-1">{q.question}</h5>
                </div>
                
                {/* Options - PERBAIKAN DITERAPKAN DI SINI */}
                {q.type === 'multiple_choice' && Array.isArray(q.options) && (
                  <div className="ms-5">
                    {q.options.map((option: Option) => (
                      <div key={option.value} className="form-check mb-2">
                        <input
                          className="form-check-input"
                          type="radio"
                          name={q.id}
                          id={`${q.id}-${option.value}`}
                          value={option.value}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          checked={answers[q.id] === option.value}
                          disabled={loading}
                        />
                        <label 
                          className="form-check-label" 
                          htmlFor={`${q.id}-${option.value}`}
                          style={{ cursor: 'pointer' }}
                        >
                          <strong>{option.value.toUpperCase()}.</strong> {option.label}
                        </label>
                      </div>
                    ))}
                  </div>
                )}

                {/* Essay (jika ada) */}
                {q.type === 'essay' && (
                  <div className="ms-5">
                    <textarea
                      className="form-control"
                      rows={4}
                      placeholder="Ketik jawaban Anda di sini..."
                      value={answers[q.id] || ''}
                      onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                      disabled={loading}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
        
        {/* Submit Button */}
        <div className="card shadow-sm border-0 mb-5">
          <div className="card-body p-4">
            <div className="text-center">
              <p className="text-muted mb-3">
                Pastikan Anda telah menjawab semua pertanyaan sebelum submit
              </p>
              <button 
                type="submit" 
                className="btn btn-success btn-lg px-5"
                disabled={loading || answeredCount < totalQuestions}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Memproses...
                  </>
                ) : (
                  <>
                    <CheckCircle size={20} className="me-2" />
                    Selesai & Kirim Jawaban
                  </>
                )}
              </button>
              
              {answeredCount < totalQuestions && (
                <div className="alert alert-warning mt-3 mb-0">
                  Anda masih perlu menjawab <strong>{totalQuestions - answeredCount}</strong> soal lagi
                </div>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
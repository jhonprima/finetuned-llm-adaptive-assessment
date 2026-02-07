"use client";

import { useState, useEffect, FormEvent, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { 
  createCourseApi, 
  getCoursesApi,
  generateQuizApi
} from '../../../lib/api'; 
import { CourseDetail } from '../../../types/courses';
import { QuizGenerationRequest, QuizGenerationResponse } from '../../../types/quiz';
import { useAuth } from '../../../hooks/useAuth';
import { Upload, PlusCircle, BookOpen, BrainCircuit, Sparkles, CheckCircle, FileQuestion, X, ChevronRight, Layers, Settings } from 'lucide-react';
import styles from './page.module.css';

// --- HELPER DATA ---
const BACKGROUND_GALLERY = [
  { id: "bg_green_hex.png", url: "https://i.imgur.com/g0j6S1J.png", name: "Green Hex" },
  { id: "bg_blue_grey.png", url: "https://i.imgur.com/G4DrD33.png", name: "Blue Grey" },
  { id: "bg_blue_sky.png", url: "https://i.imgur.com/FpVjA0v.png", name: "Blue Sky" },
  { id: "bg_purple_mesh.png", url: "https://i.imgur.com/sIu2jPz.png", name: "Purple Mesh" },
  { id: "bg_orange_wave.png", url: "https://i.imgur.com/Tq9YJ3p.png", name: "Orange Wave" },
];
const ICON_GALLERY = [
  { id: "icon_cyber.png", url: "https://i.imgur.com/n14a2Yj.png", name: "Cyber" }, 
  { id: "icon_network.png", url: "https://i.imgur.com/N6M5iM8.png", name: "Network" },
  { id: "icon_code.png", url: "https://i.imgur.com/jIqI1l8.png", name: "Code" }, 
  { id: "icon_lock.png", url: "https://i.imgur.com/sEwEbHx.png", name: "Lock" }, 
  { id: "icon_data.png", url: "https://i.imgur.com/b4z4D6K.png", name: "Data" }, 
];

// --- HELPER FUNCTION: MAPPING LEVEL UI -> BACKEND ---
// Ini penting agar tidak error 422 (Beginner != easy)
const mapLevelToBackend = (uiLevel: string): string => {
  switch (uiLevel) {
    case 'Beginner': return 'easy';
    case 'Advanced': return 'hard';
    case 'Intermediate': 
    default: return 'medium'; 
  }
};

export default function ManageCoursesPage() {
  const router = useRouter();
  const { user, isClient, isLoading: isAuthLoading } = useAuth();

  // State Form Upload
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedBgId, setSelectedBgId] = useState(BACKGROUND_GALLERY[0].id);
  const [selectedIconId, setSelectedIconId] = useState(ICON_GALLERY[0].id);
  const [file, setFile] = useState<File | null>(null);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // State Grid Kursus
  const [courses, setCourses] = useState<CourseDetail[]>([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);

  // State Modal Generate Quiz/Pre-Test
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<CourseDetail | null>(null);
  const [testType, setTestType] = useState<'pre_test' | 'quiz'>('pre_test'); 
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [quizSuccess, setQuizSuccess] = useState<string | null>(null);
  
  // State Parameter Quiz
  const [quizLevel, setQuizLevel] = useState('Beginner'); // UI Level
  const [numQuestions, setNumQuestions] = useState(10);
  const [numMCQ, setNumMCQ] = useState(10);
  const [numEssay, setNumEssay] = useState(0);

  // State Modal Tanpa Modul
  const [isNoModuleModalOpen, setIsNoModuleModalOpen] = useState(false);
  const [manualTopic, setManualTopic] = useState('');
  const [manualContext, setManualContext] = useState('');
  
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchCourses = async () => {
    setIsLoadingCourses(true);
    try {
      const data: CourseDetail[] = await getCoursesApi();
      setCourses(data);
    } catch (err: any) {
      console.error("Gagal mengambil kursus:", err);
      setError(err.response?.data?.detail || "Gagal memuat daftar kursus.");
    } finally {
      setIsLoadingCourses(false);
    }
  };
  
  useEffect(() => {
    if (isClient && user?.role === 'instructor') {
      fetchCourses();
    }
    if (isClient && user?.role === 'student') {
        router.push('/dashboard'); 
    }
  }, [isClient, user, router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!file) {
      setError("Anda harus memilih file PDF/Docs untuk diunggah.");
      return;
    }
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('icon_id', selectedIconId);
      formData.append('background_image_id', selectedBgId);
      formData.append('file', file); 

      const newCourse = await createCourseApi(formData);
      setSuccess(`Kursus "${newCourse.title}" berhasil dibuat!`);
      setTitle('');
      setDescription('');
      setFile(null);
      setSelectedBgId(BACKGROUND_GALLERY[0].id);
      setSelectedIconId(ICON_GALLERY[0].id);
      fetchCourses(); 
    } catch (err: any) {
      console.error("Gagal membuat kursus:", err);
      const errorMessage = err.response?.data?.detail || err.message || 'Gagal membuat kursus.';
      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenTestModal = (
    e: React.MouseEvent, 
    course: CourseDetail, 
    type: 'pre_test' | 'quiz'
  ) => {
    e.preventDefault(); 
    e.stopPropagation(); 
    setSelectedCourse(course);
    setTestType(type);
    setIsModalOpen(true);
    setQuizError(null);
    setQuizSuccess(null);
    
    if (type === 'pre_test') {
      setQuizLevel('Beginner');
      setNumQuestions(10);
      setNumMCQ(10);
      setNumEssay(0);
    } else {
      setQuizLevel('Intermediate');
      setNumQuestions(5);
      setNumMCQ(3);
      setNumEssay(2);
    }
  };
  
  const handleCloseTestModal = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsModalOpen(false);
    setSelectedCourse(null);
    setIsGeneratingQuiz(false); 
  };
  
  const handleCancelTestGeneration = () => {
    if (isGeneratingQuiz && abortControllerRef.current) {
      abortControllerRef.current.abort(); 
      setQuizError(`Proses Generate ${testType === 'pre_test' ? 'Pre-Test' : 'Quiz'} telah dibatalkan.`);
    }
  };
  
  // --- HANDLER GENERATE QUIZ (DARI KURSUS) ---
  const handleGenerateTestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setQuizError(null);
    setQuizSuccess(null);
    
    if (!selectedCourse) {
      setQuizError("Kursus tidak dipilih.");
      return;
    }
    
    if ((numMCQ + numEssay) !== numQuestions) {
        setQuizError("Jumlah soal PG dan Esai harus sama dengan Jumlah Total.");
        return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const signal = controller.signal;

    setIsGeneratingQuiz(true);

    try {
      // PERBAIKAN: Mapping data agar sesuai dengan backend `quiz.py`
      const requestData: QuizGenerationRequest = {
        course_id: selectedCourse.course_id,
        lesson_id: selectedCourse.course_id,
        test_type: testType, 
        
        // Fix Level (Beginner -> easy)
        level: mapLevelToBackend(quizLevel),
        
        // Fix Types (Number)
        num_questions: Number(numQuestions),
        num_multiple_choice: Number(numMCQ),
        num_essay: Number(numEssay),
        
        // Fix Optional Fields
        topic: selectedCourse.title, // Gunakan judul kursus sebagai topik
        context: "" // Kirim string kosong (bukan null/undefined)
      };

      const newTest: QuizGenerationResponse = await generateQuizApi(requestData, signal); 
      
      const testLabel = testType === 'pre_test' ? 'Pre-Test' : 'Quiz';
      setQuizSuccess(`${testLabel} AI berhasil dibuat!`);
      
      setTimeout(() => {
        handleCloseTestModal();
        fetchCourses(); 
      }, 2000);

    } catch (err: any) {
      console.error("Gagal membuat test:", err);
      
      if (err.name === 'AbortError') {
        return;
      }
      
      const errorMessage = err.response?.data?.detail 
        ? JSON.stringify(err.response.data.detail) 
        : (err.message || 'Gagal membuat test.');
      setQuizError(errorMessage);
    } finally {
      abortControllerRef.current = null;
      setIsGeneratingQuiz(false);
    }
  };

  const handleOpenNoModuleModal = () => {
    setIsNoModuleModalOpen(true);
    setQuizError(null);
    setQuizSuccess(null);
    setManualTopic('');
    setManualContext('');
    setQuizLevel('Intermediate');
    setNumQuestions(5);
    setNumMCQ(3);
    setNumEssay(2);
  };

  const handleCloseNoModuleModal = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsNoModuleModalOpen(false);
    setManualTopic('');
    setManualContext('');
    setIsGeneratingQuiz(false);
  };
  
  const handleCancelNoModuleQuizGeneration = () => {
    if (isGeneratingQuiz && abortControllerRef.current) {
      abortControllerRef.current.abort();
      setQuizError("Proses Generate Kuis Mandiri telah dibatalkan.");
    }
  };

  // --- HANDLER GENERATE QUIZ (MANDIRI/TANPA MODUL) ---
  const handleGenerateNoModuleQuizSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setQuizError(null);
    setQuizSuccess(null);

    if (!manualTopic.trim()) {
      setQuizError("Topik tidak boleh kosong.");
      return;
    }

    if ((numMCQ + numEssay) !== numQuestions) {
      setQuizError("Jumlah soal PG dan Esai harus sama dengan Jumlah Total.");
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const signal = controller.signal;
    
    setIsGeneratingQuiz(true);

    try {
      // PERBAIKAN: Mapping data agar sesuai dengan backend `quiz.py`
      // Menggunakan `any` sementara agar TS tidak komplain jika interface belum update
      const requestData: any = {
        course_id: "manual_course_ref", 
        lesson_id: "manual_quiz_no_module", 
        
        topic: manualTopic,
        context: manualContext || "", // Pastikan string kosong jika undefined
        
        // Fix Level (Intermediate -> medium)
        level: mapLevelToBackend(quizLevel),
        
        // Fix Types (Number)
        num_questions: Number(numQuestions),
        num_multiple_choice: Number(numMCQ),
        num_essay: Number(numEssay),
        
        test_type: "quiz" // Default test type
      };

      const newQuiz: QuizGenerationResponse = await generateQuizApi(requestData, signal);
      setQuizSuccess(`Kuis AI berhasil dibuat untuk topik: ${manualTopic}!`);

      setTimeout(() => {
        handleCloseNoModuleModal();
      }, 2000);

    } catch (err: any) {
      console.error("Gagal membuat kuis tanpa modul:", err);
      
      if (err.name === 'AbortError') {
        return; 
      }
      
      const errorMessage = err.response?.data?.detail 
        ? JSON.stringify(err.response.data.detail)
        : (err.message || 'Gagal membuat kuis.');
        
      setQuizError(errorMessage);
    } finally {
      abortControllerRef.current = null;
      setIsGeneratingQuiz(false);
    }
  };
  
  if (!isClient || isAuthLoading || !user) {
    return (
      <div className={styles.loadingContainer}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }
  
  if (user.role !== 'instructor') {
    return (
      <div className={styles.accessDenied}>
        <div className="alert alert-danger">
          <h4>Akses Ditolak</h4>
          <p>Halaman ini hanya untuk Dosen.</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className={styles.pageWrapper}>
      {/* Header Section */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>
            <Layers className={styles.titleIcon} />
            Kelola Kursus & Assessment
          </h1>
          <p className={styles.pageSubtitle}>
            Buat dan kelola kursus, serta generate assessment berbasis AI
          </p>
        </div>
        
        <button 
          className={`btn ${styles.btnCreateQuiz}`}
          onClick={handleOpenNoModuleModal}
        >
          <Sparkles size={20} />
          <span>Buat Kuis Mandiri</span>
        </button>
      </div>
      
      {/* Form Create Course Section */}
      <div className={styles.createCourseSection}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>
            <PlusCircle size={24} />
            Buat Kursus Baru
          </h2>
        </div>

        {error && (
          <div className={`alert alert-danger ${styles.alertCustom}`}>
            <strong>Error:</strong> {error}
          </div>
        )}
        {success && (
          <div className={`alert alert-success ${styles.alertCustom}`}>
            <CheckCircle size={20} className="me-2" />
            {success}
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          <div className={styles.formGrid}>
            {/* Left Column - Form Inputs */}
            <div className={styles.formColumn}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  Judul Kursus <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className={`form-control ${styles.formInput}`}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Dasar-Dasar Keamanan Siber"
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  Deskripsi Kursus <span className="text-danger">*</span>
                </label>
                <textarea
                  className={`form-control ${styles.formTextarea}`}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan tentang kursus ini..."
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  <Upload size={18} className="me-2" />
                  File Modul <span className="text-danger">*</span>
                </label>
                <div className={styles.fileUploadWrapper}>
                  <input 
                    type="file"
                    className={`form-control ${styles.fileInput}`}
                    accept=".pdf,.doc,.docx,.pptx,.txt"
                    onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                    required
                    disabled={isSubmitting}
                  />
                  {file && (
                    <div className={styles.filePreview}>
                      <BookOpen size={16} />
                      <span>{file.name}</span>
                    </div>
                  )}
                </div>
                <small className={styles.formHint}>
                  Format: PDF, DOC, DOCX, PPTX, TXT
                </small>
              </div>
            </div>

            {/* Right Column - Visual Customization */}
            <div className={styles.formColumn}>
              <div className={styles.customizationSection}>
                <h3 className={styles.customizationTitle}>
                  <Settings size={20} />
                  Kustomisasi Visual
                </h3>

                {/* Preview Card */}
                <div className={styles.previewCard}>
                  <div 
                    className={styles.previewBackground}
                    style={{ 
                      backgroundImage: `url(${BACKGROUND_GALLERY.find(bg => bg.id === selectedBgId)?.url})`,
                    }}
                  >
                    <div className={styles.previewOverlay}>
                      <img 
                        src={ICON_GALLERY.find(ic => ic.id === selectedIconId)?.url} 
                        className={styles.previewIcon}
                        alt="icon"
                      />
                      <h4 className={styles.previewTitle}>
                        {title || 'Judul Kursus'}
                      </h4>
                    </div>
                  </div>
                  <div className={styles.previewBody}>
                    <p className={styles.previewDescription}>
                      {description || 'Deskripsi kursus akan muncul di sini...'}
                    </p>
                  </div>
                </div>

                {/* Background Gallery */}
                <div className={styles.gallerySection}>
                  <label className={styles.galleryLabel}>Pilih Latar Belakang</label>
                  <div className={styles.galleryGrid}>
                    {BACKGROUND_GALLERY.map(bg => (
                      <div
                        key={bg.id}
                        className={`${styles.galleryItem} ${selectedBgId === bg.id ? styles.galleryItemActive : ''}`}
                        style={{ backgroundImage: `url(${bg.url})` }}
                        onClick={() => setSelectedBgId(bg.id)}
                        title={bg.name}
                      >
                        {selectedBgId === bg.id && (
                          <div className={styles.selectedBadge}>
                            <CheckCircle size={16} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Icon Gallery */}
                <div className={styles.gallerySection}>
                  <label className={styles.galleryLabel}>Pilih Ikon</label>
                  <div className={styles.galleryGrid}>
                    {ICON_GALLERY.map(icon => (
                      <div
                        key={icon.id}
                        className={`${styles.galleryItem} ${styles.iconItem} ${selectedIconId === icon.id ? styles.galleryItemActive : ''}`}
                        style={{ 
                          backgroundImage: `url(${icon.url})`,
                          backgroundSize: 'contain'
                        }}
                        onClick={() => setSelectedIconId(icon.id)}
                        title={icon.name}
                      >
                        {selectedIconId === icon.id && (
                          <div className={styles.selectedBadge}>
                            <CheckCircle size={16} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.formActions}>
            <button 
              type="submit" 
              className={`btn ${styles.btnSubmit}`}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Mengunggah...
                </>
              ) : (
                <>
                  <PlusCircle size={20} />
                  <span>Buat Kursus</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
      
      {/* Courses Grid Section */}
      <div className={styles.coursesSection}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>
            <BookOpen size={24} />
            Daftar Kursus
          </h2>
          {courses.length > 0 && (
            <span className={styles.coursesCount}>
              {courses.length} Kursus
            </span>
          )}
        </div>
        
        {isLoadingCourses && (
          <div className={styles.loadingGrid}>
            <div className="spinner-border text-primary" role="status"></div>
            <p>Memuat kursus...</p>
          </div>
        )}
        
        {!isLoadingCourses && courses.length === 0 && (
          <div className={styles.emptyState}>
            <BookOpen size={64} className={styles.emptyIcon} />
            <h3>Belum Ada Kursus</h3>
            <p>Mulai dengan membuat kursus baru menggunakan form di atas</p>
          </div>
        )}
        
        {!isLoadingCourses && courses.length > 0 && (
          <div className={styles.coursesGrid}>
            {courses.map((course) => (
              <div key={course.course_id} className={styles.courseCard}>
                <Link href={`/dashboard/courses/${course.course_id}`} className={styles.courseLink}>
                  <div 
                    className={styles.courseImage}
                    style={{ 
                      backgroundImage: `url(${BACKGROUND_GALLERY.find(bg => bg.id === course.background_image_id)?.url})`
                    }}
                  >
                    <img 
                      src={ICON_GALLERY.find(ic => ic.id === course.icon_id)?.url} 
                      className={styles.courseIcon}
                      alt="icon"
                    />
                  </div>
                </Link>
                
                <div className={styles.courseBody}>
                  <h3 className={styles.courseTitle}>{course.title}</h3>
                  <p className={styles.courseDescription}>
                    {course.description.length > 90 
                      ? `${course.description.substring(0, 90)}...` 
                      : course.description
                    }
                  </p>

                  <div className={styles.courseActions}>
                    <button
                      className={`${styles.btnAction} ${styles.btnPreTest}`}
                      onClick={(e) => handleOpenTestModal(e, course, 'pre_test')}
                    >
                      <FileQuestion size={18} />
                      <span>Pre-Test</span>
                    </button>
                    
                    <button
                      className={`${styles.btnAction} ${styles.btnQuiz}`}
                      onClick={(e) => handleOpenTestModal(e, course, 'quiz')}
                    >
                      <BrainCircuit size={18} />
                      <span>Quiz</span>
                    </button>
                  </div>

                  <Link 
                    href={`/dashboard/courses/${course.course_id}`}
                    className={styles.viewDetailsLink}
                  >
                    Lihat Detail
                    <ChevronRight size={16} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      
      {/* Modal: Generate Pre-Test / Quiz */}
      {isModalOpen && selectedCourse && (
        <div className={styles.modalOverlay} onClick={handleCloseTestModal}>
          <div className={styles.modalDialog} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalContent}>
              <div className={`${styles.modalHeader} ${testType === 'pre_test' ? styles.headerPreTest : styles.headerQuiz}`}>
                <h3 className={styles.modalTitle}>
                  {testType === 'pre_test' ? (
                    <><FileQuestion size={24} />Generate Pre-Test AI</>
                  ) : (
                    <><BrainCircuit size={24} />Generate Quiz AI</>
                  )}
                </h3>
                <button 
                  type="button" 
                  className={styles.btnClose}
                  onClick={handleCloseTestModal}
                >
                  <X size={24} />
                </button>
              </div>
              
              <form onSubmit={handleGenerateTestSubmit}>
                <div className={styles.modalBody}>
                  <div className={styles.courseInfo}>
                    <div className={styles.infoRow}>
                      <span className={styles.infoLabel}>Kursus:</span>
                      <span className={styles.infoValue}>{selectedCourse.title}</span>
                    </div>
                    <div className={styles.infoRow}>
                      <span className={styles.infoLabel}>Tipe:</span>
                      <span className={styles.infoValue}>
                        {testType === 'pre_test' ? 'Pre-Test (Sebelum Belajar)' : 'Quiz (Setelah Belajar)'}
                      </span>
                    </div>
                  </div>

                  {quizError && (
                    <div className={`alert alert-danger ${styles.modalAlert}`}>
                      {quizError}
                    </div>
                  )}
                  {quizSuccess && (
                    <div className={`alert alert-success ${styles.modalAlert}`}>
                      <CheckCircle size={20} className="me-2" />
                      {quizSuccess}
                    </div>
                  )}
                  
                  <div className={styles.formGrid2Col}>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Tingkat Kesulitan</label>
                      <select 
                        className={`form-select ${styles.formInput}`}
                        value={quizLevel}
                        onChange={(e) => setQuizLevel(e.target.value)}
                        disabled={isGeneratingQuiz}
                      >
                        <option value="Beginner">Beginner (Pemula)</option>
                        <option value="Intermediate">Intermediate (Menengah)</option>
                        <option value="Advanced">Advanced (Mahir)</option>
                      </select>
                    </div>
                    
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Jumlah Total Soal</label>
                      <input 
                        type="number"
                        className={`form-control ${styles.formInput}`}
                        value={Number.isNaN(numQuestions) ? '' : numQuestions}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setNumQuestions(isNaN(val) ? 0 : val);
                        }}
                        min="1"
                        max="20"
                        disabled={isGeneratingQuiz}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Pilihan Ganda</label>
                      <input 
                        type="number"
                        className={`form-control ${styles.formInput}`}
                        value={Number.isNaN(numMCQ) ? '' : numMCQ}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setNumMCQ(isNaN(val) ? 0 : val);
                        }}
                        min="0"
                        disabled={isGeneratingQuiz}
                      />
                    </div>
                    
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Esai</label>
                      <input 
                        type="number"
                        className={`form-control ${styles.formInput}`}
                        value={Number.isNaN(numEssay) ? '' : numEssay}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setNumEssay(isNaN(val) ? 0 : val);
                        }}
                        min="0"
                        disabled={isGeneratingQuiz}
                      />
                    </div>
                  </div>
                </div>
                
                <div className={styles.modalFooter}>
                  <button 
                    type="button"
                    className={`btn ${styles.btnSecondary}`}
                    onClick={isGeneratingQuiz ? handleCancelTestGeneration : handleCloseTestModal}
                    disabled={quizSuccess !== null}
                  >
                    {isGeneratingQuiz ? 'Batalkan' : 'Tutup'}
                  </button>
                  <button 
                    type="submit"
                    className={`btn ${styles.btnPrimary}`}
                    disabled={isGeneratingQuiz || quizSuccess !== null}
                  >
                    {isGeneratingQuiz ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        AI Bekerja...
                      </>
                    ) : (
                      <>Generate {testType === 'pre_test' ? 'Pre-Test' : 'Quiz'}</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Kuis Mandiri */}
      {isNoModuleModalOpen && (
        <div className={styles.modalOverlay} onClick={handleCloseNoModuleModal}>
          <div className={`${styles.modalDialog} ${styles.modalLarge}`} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalContent}>
              <div className={`${styles.modalHeader} ${styles.headerCustom}`}>
                <h3 className={styles.modalTitle}>
                  <Sparkles size={24} />
                  Buat Kuis Mandiri (Tanpa Modul)
                </h3>
                <button 
                  type="button" 
                  className={styles.btnClose}
                  onClick={handleCloseNoModuleModal}
                >
                  <X size={24} />
                </button>
              </div>
              
              <form onSubmit={handleGenerateNoModuleQuizSubmit}>
                <div className={styles.modalBody}>
                  <div className={`alert ${styles.infoAlert}`}>
                    <Sparkles size={20} className="me-2" />
                    Buat kuis AI dengan memasukkan topik secara manual, tanpa perlu mengaitkan dengan modul yang sudah ada.
                  </div>

                  {quizError && (
                    <div className={`alert alert-danger ${styles.modalAlert}`}>
                      {quizError}
                    </div>
                  )}
                  {quizSuccess && (
                    <div className={`alert alert-success ${styles.modalAlert}`}>
                      <CheckCircle size={20} className="me-2" />
                      {quizSuccess}
                    </div>
                  )}
                  
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>
                      Topik / Judul <span className="text-danger">*</span>
                    </label>
                    <input 
                      type="text"
                      className={`form-control ${styles.formInput}`}
                      value={manualTopic}
                      onChange={(e) => setManualTopic(e.target.value)}
                      placeholder="Contoh: Keamanan Jaringan Komputer"
                      disabled={isGeneratingQuiz}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>
                      Konteks / Deskripsi (Opsional)
                    </label>
                    <textarea 
                      className={`form-control ${styles.formTextarea}`}
                      rows={4}
                      value={manualContext}
                      onChange={(e) => setManualContext(e.target.value)}
                      placeholder="Berikan konteks untuk membantu AI menghasilkan kuis yang lebih relevan..."
                      disabled={isGeneratingQuiz}
                    />
                  </div>

                  <hr className={styles.divider} />

                  <div className={styles.formGrid2Col}>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Tingkat Kesulitan</label>
                      <select 
                        className={`form-select ${styles.formInput}`}
                        value={quizLevel}
                        onChange={(e) => setQuizLevel(e.target.value)}
                        disabled={isGeneratingQuiz}
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                    
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Jumlah Total Soal</label>
                      <input 
                        type="number"
                        className={`form-control ${styles.formInput}`}
                        value={Number.isNaN(numQuestions) ? '' : numQuestions}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setNumQuestions(isNaN(val) ? 0 : val);
                        }}
                        min="1"
                        max="20"
                        disabled={isGeneratingQuiz}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Pilihan Ganda</label>
                      <input 
                        type="number"
                        className={`form-control ${styles.formInput}`}
                        value={Number.isNaN(numMCQ) ? '' : numMCQ}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setNumMCQ(isNaN(val) ? 0 : val);
                        }}
                        min="0"
                        disabled={isGeneratingQuiz}
                      />
                    </div>
                    
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Esai</label>
                      <input 
                        type="number"
                        className={`form-control ${styles.formInput}`}
                        value={Number.isNaN(numEssay) ? '' : numEssay}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setNumEssay(isNaN(val) ? 0 : val);
                        }}
                        min="0"
                        disabled={isGeneratingQuiz}
                      />
                    </div>
                  </div>
                </div>
                
                <div className={styles.modalFooter}>
                  <button 
                    type="button"
                    className={`btn ${styles.btnSecondary}`}
                    onClick={isGeneratingQuiz ? handleCancelNoModuleQuizGeneration : handleCloseNoModuleModal}
                    disabled={quizSuccess !== null}
                  >
                    {isGeneratingQuiz ? 'Batalkan' : 'Tutup'}
                  </button>
                  <button 
                    type="submit"
                    className={`btn ${styles.btnSuccess}`}
                    disabled={isGeneratingQuiz || quizSuccess !== null}
                  >
                    {isGeneratingQuiz ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        AI Bekerja...
                      </>
                    ) : (
                      <>
                        <Sparkles size={18} className="me-2" />
                        Generate Kuis
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
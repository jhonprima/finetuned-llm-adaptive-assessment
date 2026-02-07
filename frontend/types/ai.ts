// File: frontend/types/ai.ts
// Ini adalah "kamus" tipe data TypeScript kita untuk RAG.
// Ini HARUS SAMA PERSIS dengan 'backend_ai/app/models/ai.py' (File 7)

/**
 * Tipe data untuk Konteks yang diambil (Retrieved Context).
 * Sesuai dengan Pydantic model 'RetrievedContext' di backend.
 */
export interface RetrievedContext {
  source_id: string;
  content: string;
  score: number;
}

/**
 * Tipe data untuk Respons RAG.
 * Sesuai dengan Pydantic model 'AIGenerateResponse' di backend.
 */
export interface AIGenerateResponse {
  answer: string;
  retrieved_contexts: RetrievedContext[];
  request_id?: string | null;
}

/**
 * Tipe data ini HANYA UNTUK FRONTEND.
 * Ini mendefinisikan struktur untuk daftar (list) pesan
 * yang akan kita tampilkan di UI chat.
 */
export interface ChatMessage {
  id: string; // ID unik untuk React key
  role: 'user' | 'bot';
  content: string;
  contexts?: RetrievedContext[]; // (Opsional) simpan konteks untuk debugging
}
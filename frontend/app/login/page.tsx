// File: frontend/app/login/page.tsx
// Halaman ini berisi formulir login
"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
// Impor 'useAuthStore' dari "Otak" kita (File 3)
// (Pastikan path ini benar, 'app/store/...' atau '../store/...'
// tergantung di mana Anda menyimpannya)
import { useAuthStore } from '../store/authStore'; 
import Link from 'next/link';

export default function LoginPage() {
  // --- UI State (Ini sudah sempurna) ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  // --- Ambil Fungsi & State dari "Otak" (Zustand) ---
  // Ambil fungsi 'login' (yang mengharapkan email & password)
  const login = useAuthStore((state) => state.login);
  // Ambil state 'isLoading' (yang dikelola oleh store)
  const isLoading = useAuthStore((state) => state.isLoading);
  
  const router = useRouter();

  // --- INI ADALAH FUNGSI YANG DIPERBAIKI ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    // (setLoading(true) tidak diperlukan, store akan menanganinya)

    try {
      // 1. CUKUP PANGGIL FUNGSI 'login' DARI STORE KITA.
      //    (Store (File 3) akan memanggil api.ts (File 1),
      //    menyimpan token, dan mengambil profil user)
      await login(email, password);

      // 2. Jika login di atas berhasil (tidak melempar error),
      //    arahkan ke halaman utama.
      router.push('/dashboard'); 
      
    } catch (err: any) {
      // 3. Jika store (File 3) melempar error (mis. 401, 404),
      //    tangkap error itu di sini dan tampilkan.
      console.error(err);
      
      // Coba ambil pesan 'detail' dari backend FastAPI
      const errorMessage = err.response?.data?.detail || err.message || 'Email atau password salah';
      setError(errorMessage);
    }
    // (setLoading(false) tidak diperlukan, store akan menanganinya)
  };
  
  // --- UI (Tidak ada perubahan, ini sudah sempurna) ---
  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-4">
          <div className="card shadow-sm">
            <div className="card-body p-4">
              <h3 className="card-title text-center mb-4">Login</h3>
              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="email" className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading} // Tambahkan ini
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="password" className="form-label">Password</label>
                  <input
                    type="password"
                    className="form-control"
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isLoading} // Tambahkan ini
                  />
                </div>
                <button 
                  type="submit" 
                  className="btn btn-primary w-100"
                  disabled={isLoading} // Gunakan 'isLoading' dari store
                >
                  {isLoading ? 'Loading...' : 'Login'}
                </button>
              </form>
              <div className="text-center mt-3">
                <small>
                  Belum punya akun? <Link href="/register">Daftar di sini</Link>
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
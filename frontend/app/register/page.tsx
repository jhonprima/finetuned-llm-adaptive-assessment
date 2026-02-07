// File: frontend/app/register/page.tsx
// Halaman ini berisi formulir pendaftaran
"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
// Impor 'useAuthStore' dari "Otak" kita (File 3)
// (Pastikan path ini benar: '../store/authStore')
import { useAuthStore } from '../store/authStore'; 
import Link from 'next/link';

export default function RegisterPage() {
  // --- UI State (Sinkron dengan Backend File 6) ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // PERBAIKAN 1: Pastikan state-nya 'fullName'
  const [fullName, setFullName] = useState(''); 
  const [error, setError] = useState<string | null>(null);
  
  // --- Ambil Fungsi & State dari "Otak" (Zustand) ---
  const register = useAuthStore((state) => state.register);
  const isLoading = useAuthStore((state) => state.isLoading);
  
  const router = useRouter();

  // --- PERBAIKAN 2: handleSubmit sekarang menggunakan 'store' ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    if (password.length < 8) {
        setError("Password harus minimal 8 karakter.");
        return;
    }

    try {
      // 1. PANGGIL 'register' DARI STORE KITA.
      //    (Store akan memanggil api.ts, yang mengirim 'full_name' dengan benar)
      await register(email, password, fullName); // Kirim 'fullName'

      // 2. JIKA SUKSES, STORE OTOMATIS LOGIN.
      //    Arahkan ke halaman utama (dashboard).
      router.push('/dashboard'); 
      
    } catch (err: any) {
      // 3. Tangani error
      console.error(err);
      
      const errorMessage = err.response?.data?.detail || err.message || 'Gagal mendaftar.';
      setError(errorMessage);
    }
  };
  
  // --- UI (Pastikan 'name' -> 'fullName') ---
  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-4">
          <div className="card shadow-sm">
            <div className="card-body p-4">
              <h3 className="card-title text-center mb-4">Daftar Akun Baru</h3>
              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="fullName" className="form-label">Nama Lengkap</label>
                  <input
                    type="text"
                    className="form-control"
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    disabled={isLoading}
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="email" className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading}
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
                    disabled={isLoading}
                  />
                </div>
                {/* Kita hapus dropdown 'role' */}
                <button 
                  type="submit" 
                  className="btn btn-primary w-100"
                  disabled={isLoading}
                >
                  {isLoading ? 'Loading...' : 'Daftar & Login'}
                </button>
              </form>
              <div className="text-center mt-3">
                <small>
                  Sudah punya akun? <Link href="/login">Login di sini</Link>
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
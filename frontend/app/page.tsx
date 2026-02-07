// File: frontend/app/page.tsx
// Homepage ini sekarang menjadi Dashboard yang aman
"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../hooks/useAuth'; // Ambil status login

export default function HomePage() {
  const { user, isAuthenticated, isClient } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Jika hook sudah selesai loading di client DAN user belum login
    if (isClient && !isAuthenticated) {
      // Arahkan paksa ke halaman login
      router.push('/login');
    }
  }, [isClient, isAuthenticated, router]); // Jalankan saat status berubah

  // Tampilkan loading jika hook belum siap
  if (!isClient || !user) {
    return (
        <div className="d-flex justify-content-center mt-5">
            <div className="spinner-border" role="status">
                <span className="visually-hidden">Loading...</span>
            </div>
        </div>
    );
  }

  // Jika sudah login, tampilkan dashboard
  return (
    <div>
      <div className="alert alert-success">
        Selamat datang kembali, <strong>{user.email}</strong>!
      </div>

      <h1>Dashboard</h1>
      <p>Anda login sebagai: <strong>{user.role}</strong></p>

      {/* Tampilkan konten adaptif di sini */}
      {user.role === 'instructor' ? (
        <div>
          <h4>Panel Dosen</h4>
          <p>Anda dapat mengelola modul dan melihat progres mahasiswa.</p>
        </div>
      ) : (
        <div>
          <h4>Panel Mahasiswa</h4>
          <p>Silakan mulai pembelajaran Anda melalui link di Navbar.</p>
          {/* Nanti kita tambahkan daftar kursus di sini */}
        </div>
      )}
    </div>
  );
}
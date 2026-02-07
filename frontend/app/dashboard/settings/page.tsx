// File: frontend/app/dashboard/settings/page.tsx
// (Perbaikan FINAL - Memperbaiki syntax error 'Expected </')
//
// SINKRONISASI:
// - Memanggil 'changePasswordApi' (dari File 1 Frontend).
// - Mengirim data 'UserChangePassword' (dari File 2 Frontend).
// - Menangani respons sukses/error dari 'user_service.py' (File 16 Backend).

"use client";

import { useState } from 'react';
// Impor "Sistem Saraf" (File 1 Frontend)
// (Pastikan path ini benar: naik 3 level)
import { changePasswordApi } from '../../../lib/api'; 
// Impor "Kamus Data" (File 2 Frontend)
import { UserChangePassword } from '../../../types/auth';

export default function SettingsPage() {
  // --- State untuk Form ---
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // --- State untuk UI Feedback ---
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // --- Fungsi Handler ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);

    // 1. Validasi Client-Side
    if (newPassword.length < 8) {
      setError("Password baru harus minimal 8 karakter.");
      setIsLoading(false);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Password baru dan konfirmasi password tidak cocok.");
      setIsLoading(false);
      return;
    }

    try {
      // 2. Siapkan data (sesuai Tipe Data File 2 Frontend)
      const data: UserChangePassword = {
        old_password: oldPassword,
        new_password: newPassword,
      };

      // 3. Panggil API (dari File 1 Frontend)
      //    (Interceptor akan otomatis melampirkan token)
      const response = await changePasswordApi(data);
      
      // 4. Tampilkan pesan sukses dari backend
      setSuccess(response.message); // misal: "Password Anda berhasil diperbarui."
      
      // Kosongkan form
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');

    } catch (err: any) {
      // 5. Tangani error dari backend (misal: 401 "Password lama salah")
      console.error("Gagal mengubah password:", err);
      const errorMessage = err.response?.data?.detail || err.message || 'Gagal mengubah password.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };
  
  // --- UI ---
  return (
    <div>
      <h1 className="mb-4">Pengaturan Akun</h1>
      
      {/* --- Form Ubah Password --- */}
      <div className="card shadow-sm">
        <div className="card-body">
          <h5 className="card-title">Ubah Password</h5>
          <p className="card-text text-muted">
            Pastikan Anda menggunakan password yang kuat (minimal 8 karakter).
          </p>
          
          {/* Tampilkan Pesan Sukses atau Error */}
          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}
          {success && (
            <div className="alert alert-success" role="alert">
              {success}
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            {/* Field 1: Password Lama */}
            <div className="mb-3">
              <label htmlFor="oldPassword" className="form-label">Password Lama</label>
              <input
                type="password"
                className="form-control"
                id="oldPassword"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            
            {/* Field 2: Password Baru */}
            <div className="mb-3">
              <label htmlFor="newPassword" className="form-label">Password Baru</label>
              <input
                type="password"
                className="form-control"
                id="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            
            {/* Field 3: Konfirmasi Password Baru */}
            <div className="mb-3">
              <label htmlFor="confirmPassword" className="form-label">Konfirmasi Password Baru</label>
              <input
                type="password"
                className="form-control"
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={isLoading}
            >
              {isLoading ? 'Menyimpan...' : 'Simpan Perubahan Password'}
            </button>
          </form>
        </div>
      </div>
      
      {/* (Kita bisa tambahkan Form 'Perbarui Profil' di sini nanti) */}
      
    </div>
  );
} // <-- Ini adalah tag penutup yang HILANG sebelumnya
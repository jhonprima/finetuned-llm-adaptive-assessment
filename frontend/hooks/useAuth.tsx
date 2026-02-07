// File: frontend/hooks/useAuth.tsx
// (Perbaikan FINAL - Menambahkan 'isLoading' DAN 'updateUserProfile')
"use client"; // Ini wajib untuk hooks yang menggunakan useEffect

import { useEffect, useState } from 'react';

// SINKRONISASI: Path ini harus benar.
// Asumsi:
// - File ini: frontend/hooks/useAuth.tsx
// - Store:   frontend/app/store/authStore.ts
// Path yang benar adalah:
import { useAuthStore } from '../app/store/authStore'; 

export const useAuth = () => {
  // Ambil state dan fungsi dari store Zustand
  const { 
    token, 
    user, 
    isAuthenticated, 
    login, 
    logout, 
    initialize,
    // --- INI ADALAH PERBAIKANNYA (BAGIAN 1) ---
    updateUserProfile, // <--- 1. Ambil 'updateUserProfile' dari store
    isLoading          // <--- 1. Ambil 'isLoading' dari store
  } = useAuthStore();

  // State untuk memastikan hook ini hanya berjalan di sisi client
  // (mencegah hydration error)
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // Saat komponen dimuat di client, jalankan initialize
    setIsClient(true);
    initialize();
  }, [initialize]); // initialize dijamin stabil oleh Zustand

  // Kembalikan semua yang dibutuhkan oleh komponen lain
  // Tapi HANYA jika sudah di client side
  return {
    token: isClient ? token : null,
    user: isClient ? user : null,
    isAuthenticated: isClient ? isAuthenticated : false,
    login,
    logout,
    isClient,
    // --- INI ADALAH PERBAIKANNYA (BAGIAN 2) ---
    updateUserProfile, // <--- 2. Kembalikan (ekspos) 'updateUserProfile'
    isLoading: isClient ? isLoading : true // <--- 2. Kembalikan (ekspos) 'isLoading'
                                          // (Kita kembalikan 'true' jika belum di client)
  };
};

// Komponen wrapper untuk memastikan inisialisasi terjadi
// (Tidak ada perubahan di sini, ini sudah benar)
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  // Panggil hook di sini agar useEffect-nya berjalan
  useAuth(); 
  return <>{children}</>;
};
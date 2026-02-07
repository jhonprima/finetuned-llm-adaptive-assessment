// File: frontend/app/(dashboard)/layout.tsx
// (Pembaruan FINAL - Menambahkan Chatbot)

"use client"; // WAJIB untuk 'useAuth', 'useRouter', 'useEffect'

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Impor "Otak" (Zustand Hook) kita
import { useAuth } from '../../hooks/useAuth';

// Impor Sidebar (yang baru kita buat di app/components)
import Sidebar from '../components/Sidebar';

// --- IMPOR BARU ---
// Impor Chatbot (File 7 kita)
import Chatbot from '../components/Chatbot'; 
// -----------------

// Impor CSS kita
import styles from './layout.module.css';

// Ini adalah Komponen Loading sederhana
const DashboardLoadingSpinner = () => {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      {/* Anda bisa ganti ini dengan spinner Bootstrap jika mau */}
      <h2>Memuat Dasbor...</h2>
    </div>
  );
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Ambil status autentikasi dari "Otak" (Zustand)
  const { isAuthenticated, isLoading, isClient } = useAuth();
  const router = useRouter();

  // --- LOGIKA "PENJAGA" (Protected Route) ---
  useEffect(() => {
    if (isClient && !isLoading) {
      if (!isAuthenticated) {
        // Jika TIDAK login, "tendang" kembali ke halaman login
        console.warn("Akses ditolak. Mengarahkan ke /login...");
        router.push('/login');
      }
    }
  }, [isClient, isAuthenticated, isLoading, router]);
  
  // ------------------------------------------

  // Tampilkan loading spinner selagi 'initialize()' berjalan
  if (!isClient || isLoading) {
    return <DashboardLoadingSpinner />;
  }

  // Tampilkan 'null' selagi redirect terjadi
  if (!isAuthenticated) {
    return null;
  }

  // --- LOGIKA "PERAKIT" ---
  // Render layout dasbor yang sesungguhnya.
  return (
    <div className={styles.layoutWrapper}>
      {/* 1. Sidebar di kiri */}
      <Sidebar />
      
      {/* 2. Konten Halaman (kanan) */}
      <main className={styles.mainContent}>
        {children}
      </main>
      
      {/* --- TAMBAHAN BARU (Sesuai permintaan Anda) --- */}
      {/* 3. Chatbot (Gelembung & Modal) */}
      <Chatbot />
      {/* ------------------------------------------- */}
    </div>
  );
}
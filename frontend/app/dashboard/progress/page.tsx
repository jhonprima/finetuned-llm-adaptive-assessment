"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../hooks/useAuth';

export default function ProgressRedirectPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && user) {
      if (user.role === 'student') {
        // Jika Siswa: Arahkan ke halaman detail progres milik sendiri
        router.replace(`/dashboard/progress/${user.user_id}`);
      } else if (user.role === 'instructor') {
        // Jika Dosen: Arahkan ke Manage Students (karena dosen memantau dari sana)
        router.replace('/dashboard/manage-students');
      }
    }
  }, [user, isLoading, router]);

  return (
    <div className="d-flex justify-content-center align-items-center vh-100">
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
      <span className="ms-2">Mengambil data progres Anda...</span>
    </div>
  );
}
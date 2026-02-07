// File: frontend/app/store/authStore.ts
// (Pembaruan - Menambahkan 'updateUserProfile')

import { create } from 'zustand';
// Impor "Kamus Data" kita (File 2 Frontend)
// PERBAIKAN: Impor 'UserUpdateProfile' (yang baru kita tambahkan)
import { UserPublic, Token, UserUpdateProfile } from '@/types/auth'; 
// Impor "Sistem Saraf" kita (File 1 Frontend)
// PERBAIKAN: Impor 'updateProfileApi' (yang baru kita tambahkan)
import api, { 
  loginUserApi, 
  registerUserApi, 
  getMyProfileApi, 
  updateProfileApi 
} from '@/lib/api';

// 1. Definisikan tipe data untuk State & Actions
interface AuthState {
  token: string | null;
  user: UserPublic | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  // Aksi (Actions)
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  initialize: () => Promise<void>;
  // --- TAMBAHAN BARU (LANGKAH 6.1 KITA) ---
  // Fungsi baru untuk memperbarui state user secara global
  updateUserProfile: (data: UserUpdateProfile) => Promise<void>;
}

// 2. Buat Store (Inilah 'useAuthStore' yang Anda gunakan di hook)
export const useAuthStore = create<AuthState>((set, get) => ({
  // --- STATE (Data Awal) ---
  token: null,
  user: null,
  isAuthenticated: false,
  isLoading: true, // Mulai dengan 'loading' sampai 'initialize' selesai

  // --- ACTIONS (Fungsi-fungsi) ---

  /**
   * Menginisialisasi state dari localStorage.
   * (SINKRON - Sudah selesai & berfungsi)
   */
  initialize: async () => {
    // (Kode 'initialize' Anda yang sudah ada di sini)
    // (Kita singkat untuk kejelasan, tapi di file Anda harus lengkap)
    // ...
    // console.log("AuthStore: Menginisialisasi...");
    const token = localStorage.getItem('accessToken');
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      try {
        const user = await getMyProfileApi(); 
        set({ token, user, isAuthenticated: true, isLoading: false });
      } catch (error) {
        localStorage.removeItem('accessToken');
        delete api.defaults.headers.common['Authorization'];
        set({ token: null, user: null, isAuthenticated: false, isLoading: false });
      }
    } else {
      set({ isLoading: false });
    }
  },

  /**
   * Menjalankan login dengan memanggil API (File 1)
   * (SINKRON - Sudah selesai & berfungsi)
   */
  login: async (email, password) => {
    // (Kode 'login' Anda yang sudah ada di sini)
    // ...
    set({ isLoading: true });
    try {
      const data: Token = await loginUserApi(email, password);
      localStorage.setItem('accessToken', data.access_token);
      api.defaults.headers.common['Authorization'] = `Bearer ${data.access_token}`;
      const user = await getMyProfileApi();
      set({ token: data.access_token, user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  /**
   * Menjalankan register dengan memanggil API (File 1)
   * (SINKRON - Sudah selesai & berfungsi)
   */
  register: async (email, password, fullName) => {
    // (Kode 'register' Anda yang sudah ada di sini)
    // ...
    set({ isLoading: true });
    try {
      const data: Token = await registerUserApi(email, password, fullName); 
      localStorage.setItem('accessToken', data.access_token);
      api.defaults.headers.common['Authorization'] = `Bearer ${data.access_token}`;
      const user = await getMyProfileApi();
      set({ token: data.access_token, user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  /**
   * Membersihkan state dan localStorage
   * (SINKRON - Sudah selesai & berfungsi)
   */
  logout: () => {
    // (Kode 'logout' Anda yang sudah ada di sini)
    // ...
    localStorage.removeItem('accessToken');
    delete api.defaults.headers.common['Authorization'];
    set({ token: null, user: null, isAuthenticated: false, isLoading: false });
  },

  // --- FUNGSI BARU (LANGKAH 6.1 KITA) ---
  updateUserProfile: async (data: UserUpdateProfile) => {
    console.log("AuthStore: Mencoba update profil...");
    set({ isLoading: true }); // (Opsional: tambahkan loading state)
    try {
      // 1. Panggil "Sistem Saraf" (File 1 Frontend)
      const updatedUser = await updateProfileApi(data);
      
      // 2. Perbarui "Otak" (State) dengan data user baru
      //    Ini akan otomatis memperbarui nama di Sidebar Anda!
      set({ user: updatedUser, isLoading: false });
      console.log("AuthStore: Update profil sukses, user baru:", updatedUser);

    } catch (error) {
      console.error("AuthStore: Gagal update profil.", error);
      set({ isLoading: false });
      throw error; // Lemparkan error agar Halaman Profile bisa menanganinya
    }
  },
}));
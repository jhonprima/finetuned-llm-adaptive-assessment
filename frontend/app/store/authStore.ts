// File: frontend/app/store/authStore.ts

import { create } from 'zustand';
import { UserPublic, Token, UserUpdateProfile } from '@/types/auth'; 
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
    updateUserProfile: (data: UserUpdateProfile) => Promise<void>;
}

// 2. Buat Store
export const useAuthStore = create<AuthState>((set, get) => ({
    // --- STATE (Data Awal) ---
    token: null,
    user: null,
    isAuthenticated: false,
    isLoading: true, // Mulai dengan 'true' sampai inisialisasi selesai

    // --- ACTIONS (Fungsi-fungsi) ---

    /**
     * Menginisialisasi state dari localStorage dan melakukan fetch user profile.
     * [FIX LOOPING]: Menambahkan guard untuk memastikan hanya berjalan SEKALI.
     */
    initialize: async () => {
        // [GUARD KRUSIAL] Jika loading sudah selesai, JANGAN JALANKAN LAGI.
        // Ini mencegah re-render memicu fetch API berulang kali.
        if (get().isLoading === false) { 
            return; 
        }

        const token = localStorage.getItem('accessToken');
        if (token) {
            // Set loading ke TRUE jika ada token, karena kita akan fetch
            set({ isLoading: true }); 
            api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            try {
                // Fetch user data
                const user = await getMyProfileApi(); 
                // Sukses: Set isLoading ke FALSE
                set({ token, user, isAuthenticated: true, isLoading: false });
            } catch (error) {
                // Gagal: Bersihkan state & Set isLoading ke FALSE
                localStorage.removeItem('accessToken');
                delete api.defaults.headers.common['Authorization'];
                set({ token: null, user: null, isAuthenticated: false, isLoading: false });
            }
        } else {
            // Tidak ada token: Set isLoading ke FALSE (proses inisialisasi selesai)
            set({ isLoading: false });
        }
    },

    /**
     * Menjalankan login
     */
    login: async (email, password) => {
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
     * Menjalankan register
     */
    register: async (email, password, fullName) => {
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
     */
    logout: () => {
        localStorage.removeItem('accessToken');
        delete api.defaults.headers.common['Authorization'];
        set({ token: null, user: null, isAuthenticated: false, isLoading: false });
    },

    /**
     * Memperbarui profil pengguna
     */
    updateUserProfile: async (data: UserUpdateProfile) => {
        set({ isLoading: true }); 
        try {
            const updatedUser = await updateProfileApi(data);
            set({ user: updatedUser, isLoading: false });
        } catch (error) {
            console.error("AuthStore: Gagal update profil.", error);
            set({ isLoading: false });
            throw error;
        }
    },
}));
// File: frontend/types/auth.ts
// (Pembaruan - Menambahkan 'UserUpdateProfile')
//
// SINKRONISASI:
// - Dibuat agar 100% SAMA PERSIS dengan 'backend_ai/app/models/user.py' (File 6)

/**
 * Tipe data untuk respons /login dan /register.
 * (SINKRON - Sudah selesai)
 */
export interface Token {
  access_token: string;
  token_type: string;
}

/**
 * Tipe data untuk profil pengguna yang aman (tanpa password).
 * (SINKRON - Sudah selesai)
 */
export interface UserPublic {
  user_id: string;
  email: string;
  full_name: string;
  role: string;
}

/**
 * Tipe data untuk form 'Ubah Password'.
 * (SINKRON - Sudah selesai)
 */
export interface UserChangePassword {
  old_password: string;
  new_password: string;
}

// --- TAMBAHAN BARU (LANGKAH 4 KITA) ---
/**
 * Tipe data untuk form 'Ubah Profil'.
 * Sesuai dengan Pydantic model 'UserUpdateProfile' di backend.
 */
export interface UserUpdateProfile {
  // Sesuai 'backend_ai/app/models/user.py' (File 6)
  full_name: string; 
}
// -------------------------------------
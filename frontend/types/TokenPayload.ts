// File: frontend/app/types/TokenPayload.ts
// (Buat folder 'types' di dalam 'app')

export interface TokenPayload {
  user_id: string;
  email: string;
  role: string; // "student" atau "instructor"
  exp: number; // Expiration time
}
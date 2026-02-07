// File: frontend/app/layout.tsx
// (Perbaikan FINAL v2 - Menghapus <Navbar/> yang bentrok)

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
// Impor Bootstrap CSS
import 'bootstrap/dist/css/bootstrap.min.css';

// --- PERBAIKAN: Kita HANYA impor AuthProvider ---
// (Navbar akan di-handle oleh layout spesifik, BUKAN layout global)
// import Navbar from "./components/Navbar"; 
import { AuthProvider } from "../hooks/useAuth"; // (Path sudah benar)

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Cyber E-Learning",
  description: "Adaptive Learning System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {/* AuthProvider adalah SATU-SATUNYA hal
            yang perlu kita bungkus di root layout. */}
        <AuthProvider>
          
          {/* --- PERBAIKAN: <Navbar /> DIHAPUS DARI SINI --- */}
          {/* <Navbar /> */} 
          
          {/* 'children' di sini akan merender:
            1. Halaman /login (tanpa sidebar)
            2. Halaman /register (tanpa sidebar)
            3. Layout Dasbor kita ('app/dashboard/layout.tsx')
          */}
          {children}

        </AuthProvider>
        
        {/* Kita juga hapus <ClientBootstrap /> dari sini agar
            tidak bentrok dengan layout dasbor */}
        {/* <ClientBootstrap /> */}
      </body>
    </html>
  );
}
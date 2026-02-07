// File: frontend/app/components/Navbar.tsx
// Komponen Navbar adaptif berdasarkan role user (student/instructor)
// ✅ Versi sudah diperbaiki agar lolos audit aksesibilitas (axe/Edge Tools)

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../hooks/useAuth"; // Hook auth Zustand

export default function Navbar() {
  const { user, isAuthenticated, logout, isClient } = useAuth();
  const router = useRouter();

  // Fungsi logout
  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  // Hindari error hydration Next.js
  if (!isClient) {
    return (
      <nav className="navbar navbar-expand-lg navbar-dark bg-dark">
        <div className="container">
          <span className="navbar-brand">Loading...</span>
        </div>
      </nav>
    );
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark">
      <div className="container">
        {/* Logo / Brand */}
        <Link href="/" className="navbar-brand">
          Cyber E-Learning
        </Link>

        {/* Tombol toggle (responsif) — ✅ sudah diberi label aksesibilitas */}
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
          aria-controls="navbarNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
          title="Buka menu navigasi"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        {/* Bagian menu kanan */}
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav ms-auto">
            {isAuthenticated && user ? (
              // --- TAMPILAN SAAT LOGIN ---
              <>
                <li className="nav-item">
                  <Link href="/" className="nav-link">
                    Dashboard
                  </Link>
                </li>

                {/* Tampilkan link untuk INSTRUCTOR */}
                {user.role === "instructor" && (
                  <li className="nav-item">
                    <Link href="/admin/courses" className="nav-link">
                      Manage Courses
                    </Link>
                  </li>
                )}

                {/* Tampilkan link untuk STUDENT */}
                {user.role === "student" && (
                  <li className="nav-item">
                    <Link href="/pretest" className="nav-link">
                      Mulai Pre-Test
                    </Link>
                  </li>
                )}

                {/* Dropdown Profil */}
                <li className="nav-item dropdown">
                  <a
                    className="nav-link dropdown-toggle"
                    href="#"
                    role="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    {user.email} ({user.role})
                  </a>
                  <ul className="dropdown-menu dropdown-menu-dark">
                    <li>
                      <Link href="/profile" className="dropdown-item">
                        Profile
                      </Link>
                    </li>
                    <li>
                      <hr className="dropdown-divider" />
                    </li>
                    <li>
                      <button
                        className="dropdown-item"
                        onClick={handleLogout}
                        aria-label="Logout from your account"
                      >
                        Logout
                      </button>
                    </li>
                  </ul>
                </li>
              </>
            ) : (
              // --- TAMPILAN SAAT BELUM LOGIN ---
              <li className="nav-item">
                <Link href="/login" className="nav-link">
                  Login
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}

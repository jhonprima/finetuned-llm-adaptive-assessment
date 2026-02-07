// File: frontend/app/components/Sidebar.tsx

"use client";

import React from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '../../hooks/useAuth';

// 1. TAMBAHKAN 'FileQuestion' DI SINI
import {
  LayoutDashboard,
  User,
  BookCopy,
  BarChart2,
  Settings,
  LogOut,
  UserCircle,
  ShieldCheck,
  Users,
  Activity,
  FileQuestion // <--- IKON UNTUK BANK SOAL
} from 'lucide-react';

import styles from './Sidebar.module.css';

interface NavLink {
  href: string;
  label: string;
  icon: React.ElementType;
}

// --- LINK UNTUK MAHASISWA (Tidak Berubah) ---
const studentLinks: NavLink[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/personal', label: 'Personal', icon: User },
  { href: '/dashboard/courses', label: 'Courses', icon: BookCopy },
  { href: '/dashboard/progress', label: 'My Progress', icon: BarChart2 },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

// --- LINK UNTUK DOSEN (Instructor) ---
const instructorLinks: NavLink[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/personal', label: 'Personal', icon: User },
  { href: '/dashboard/manage-courses', label: 'Manage Courses', icon: ShieldCheck },
  { href: '/dashboard/manage-users', label: 'Manage Students', icon: Users },
  
  // =========================================================
  // [BARU] MENU BANK SOAL (Hanya untuk Dosen)
  // =========================================================
  { href: '/dashboard/question-bank', label: 'Bank Soal', icon: FileQuestion },
  // =========================================================

  { href: '/dashboard/ai-monitor', label: 'AI Monitor', icon: Activity },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const { user, logout, isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname(); 

  const handleLogout = () => {
    logout();
  };

  if (!isAuthenticated || !user) {
    return null; 
  }

  const navLinks = user.role === 'instructor' ? instructorLinks : studentLinks;

  return (
    <nav className={styles.sidebar}>
      <h1 className={styles.title}>Cyber E-Learning</h1>
      
      <div className={styles.nav}>
        {navLinks.map((link) => {
          // Logika active state: 
          // Jika link bukan dashboard, gunakan startsWith agar sub-halaman tetap aktif
          // (Misal: buka /dashboard/question-bank/123, menu Bank Soal tetap nyala)
          const isActive = link.href === '/dashboard' 
            ? pathname === link.href 
            : pathname.startsWith(link.href);
          
          return (
            <Link 
              href={link.href} 
              key={link.label}
              className={`${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
            >
              <link.icon className={styles.icon} />
              {link.label}
            </Link>
          );
        })}
      </div>
      
      <div className={styles.profileBox}>
        <div className={styles.profileInfo}>
          <div className={styles.profileIcon}>
            <UserCircle size={24} />
          </div>
          <div className={styles.profileDetails}>
            <div className={styles.profileName}>{user.full_name}</div>
            <div className={styles.profileEmail}>{user.email}</div>
          </div>
        </div>
        
        <button onClick={handleLogout} className={styles.logoutButton} title="Logout">
          <LogOut size={20} />
        </button>
      </div>
    </nav>
  );
}
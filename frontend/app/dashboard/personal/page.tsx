"use client";

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import styles from './Personal.module.css';
import { 
  Camera, Save, User, Mail, Hash, Book, Calendar, Shield, GraduationCap, 
  Edit2, XCircle, Building
} from 'lucide-react';

export default function PersonalPage() {
  const { user, isLoading: authLoading } = useAuth();
  
  const [formData, setFormData] = useState({
    fullName: '',
    nim: '',
    email: '',
    role: 'student',
    fakultas: 'Fakultas Vokasi',
    prodi: 'D3 Teknologi Komputer',
    angkatan: '2023',
    bio: ''
  });

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState<{msg: string, type: 'success'|'error'} | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const originalDataRef = useRef<any>(null);

  const loadUserData = () => {
    if (user) {
      const savedExtraData = localStorage.getItem(`user_extra_${user.id}`);
      const parsedExtra = savedExtraData ? JSON.parse(savedExtraData) : {};

      const initialData = {
        fullName: user.full_name || '',
        email: user.email || '',
        role: user.role || 'student', 
        nim: parsedExtra.nim || '', 
        fakultas: parsedExtra.fakultas || 'Fakultas Vokasi',
        prodi: 'D3 Teknologi Komputer', 
        angkatan: parsedExtra.angkatan || '2023',
        bio: parsedExtra.bio || ''
      };
      
      setFormData(initialData);
      originalDataRef.current = initialData; 

      if (parsedExtra.avatar) {
        setAvatarPreview(parsedExtra.avatar);
        originalDataRef.current.avatar = parsedExtra.avatar;
      }
    }
  };

  useEffect(() => {
    loadUserData();
  }, [user]);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: (currentYear + 1) - 2023 + 1 }, (_, i) => 2023 + i);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) {
      setNotification({ msg: "Ukuran foto terlalu besar! Maksimal 1MB.", type: 'error' });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleStartEdit = () => {
    setIsEditing(true);
    setNotification(null);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    if (originalDataRef.current) {
        setFormData(originalDataRef.current);
        setAvatarPreview(originalDataRef.current.avatar || null);
    }
    setNotification(null);
  };

  const handleSubmit = async () => {
    setIsSaving(true);

    try {
      if (user) {
        const extraData = {
          nim: formData.nim,
          fakultas: formData.fakultas,
          angkatan: formData.angkatan,
          role: formData.role,
          avatar: avatarPreview,
          bio: formData.bio
        };
        
        localStorage.setItem(`user_extra_${user.id}`, JSON.stringify(extraData));
        originalDataRef.current = { ...formData, avatar: avatarPreview };
      }
      await new Promise(resolve => setTimeout(resolve, 600));
      setNotification({ msg: "Profil berhasil diperbarui!", type: 'success' });
      setIsEditing(false);
    } catch (error) {
      console.error(error);
      setNotification({ msg: "Gagal menyimpan profil.", type: 'error' });
    } finally {
      setIsSaving(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  if (authLoading) return <div className="p-10 text-center text-gray-500 font-medium">Memuat profil...</div>;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Pengaturan Profil</h1>
        <p className={styles.subtitle}>Kelola informasi pribadi dan identitas akademik Anda</p>
      </div>

      {notification && (
        <div className={`mb-4 p-3 rounded-lg text-sm font-medium flex items-center gap-2 ${
          notification.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {notification.type === 'success' ? '✅' : '⚠️'} {notification.msg}
        </div>
      )}

      <div className={styles.contentGrid}>
        
        {/* KIRI: FOTO PROFIL */}
        <div className={styles.photoCard}>
          <div className={styles.cardBanner}></div>
          <div className={styles.cardContent}>
            <div className={styles.avatarContainer}>
              {avatarPreview ? (
                <img src={avatarPreview} alt="Foto Profil" className={styles.avatar} />
              ) : (
                <div className={styles.avatarPlaceholder}>
                  {formData.fullName ? formData.fullName.charAt(0).toUpperCase() : "U"}
                </div>
              )}
              
              <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" style={{ display: 'none' }} />
              <button 
                type="button" 
                className={`${styles.cameraButton} ${isEditing ? styles.showCamera : ''}`} 
                onClick={() => isEditing && fileInputRef.current?.click()} 
                title="Ganti Foto"
                disabled={!isEditing}
              >
                <Camera size={18} />
              </button>
            </div>
            
            <h3 className={styles.userName}>{formData.fullName || "User"}</h3>
            <p className={styles.userEmail}>{formData.email}</p>
            
            <div className={`${styles.roleBadge} ${formData.role === 'instructor' ? styles.badgeLecturer : styles.badgeStudent}`}>
              {formData.role === 'instructor' ? <Shield size={16}/> : <GraduationCap size={16}/>}
              <span>{formData.role === 'instructor' ? 'Dosen Pengajar' : 'Mahasiswa'}</span>
            </div>
          </div>
        </div>

        {/* KANAN: FORM DETAIL */}
        <div className={styles.formCard}>
          
          <div className={styles.formHeader}>
             <h3 className={styles.sectionTitle}>
               <User size={20} className="text-indigo-600"/>
               Informasi Akademik
             </h3>
             {!isEditing && (
                <button type="button" className={styles.editButton} onClick={handleStartEdit}>
                  <Edit2 size={16} /> Edit Profil
                </button>
             )}
          </div>
          
          <div className={styles.formGrid}>
            
            {/* Nama Lengkap */}
            <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
              <label className={styles.label}>Nama Lengkap</label>
              <div className="relative">
                <User size={18} className={styles.inputIcon} />
                <input 
                  type="text" 
                  name="fullName"
                  value={formData.fullName} 
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={styles.input} 
                />
              </div>
            </div>

            {/* Email */}
            <div className={styles.inputGroup}>
              <label className={styles.label}>Email</label>
              <div className="relative">
                <Mail size={18} className={styles.inputIcon} />
                <input type="email" value={formData.email} disabled={true} className={styles.input} />
              </div>
            </div>

            {/* NIM */}
            <div className={styles.inputGroup}>
              <label className={styles.label}>NIM / NIDN</label>
              <div className="relative">
                <Hash size={18} className={styles.inputIcon} />
                <input 
                  type="text" 
                  name="nim" 
                  value={formData.nim} 
                  onChange={handleChange} 
                  disabled={!isEditing} 
                  className={styles.input} 
                  placeholder={isEditing ? "Masukkan NIM" : "-"} 
                />
              </div>
            </div>

            {/* Fakultas - BARU */}
            <div className={styles.inputGroup}>
              <label className={styles.label}>Fakultas</label>
              <div className="relative">
                <Building size={18} className={styles.inputIcon} />
                <input 
                  type="text" 
                  name="fakultas"
                  value={formData.fakultas} 
                  onChange={handleChange}
                  disabled={!isEditing} 
                  className={styles.input}
                  placeholder={isEditing ? "Masukkan Fakultas" : "-"}
                />
              </div>
            </div>

            {/* Program Studi */}
            <div className={styles.inputGroup}>
              <label className={styles.label}>Program Studi</label>
              <div className="relative">
                <Book size={18} className={styles.inputIcon} />
                <input type="text" value={formData.prodi} disabled={true} className={`${styles.input} font-medium text-gray-700`} />
              </div>
            </div>

            {/* Angkatan */}
            <div className={styles.inputGroup}>
              <label className={styles.label}>Angkatan</label>
              <div className="relative">
                <Calendar size={18} className={styles.inputIcon} />
                <select 
                    name="angkatan" 
                    value={formData.angkatan} 
                    onChange={handleChange} 
                    disabled={!isEditing}
                    className={`${styles.input} appearance-none ${isEditing ? 'cursor-pointer' : ''}`}
                >
                  {years.map(year => ( <option key={year} value={year}>{year}</option> ))}
                </select>
              </div>
            </div>

            {/* Status Pengguna */}
            <div className={styles.inputGroup}>
              <label className={styles.label}>Status Pengguna</label>
              <div className="relative">
                <Shield size={18} className={styles.inputIcon} />
                <select 
                  name="role" 
                  value={formData.role} 
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`${styles.input} appearance-none ${isEditing ? 'cursor-pointer' : ''}`}
                >
                  <option value="student">Mahasiswa</option>
                  <option value="instructor">Dosen</option>
                </select>
              </div>
            </div>

          </div>

          {/* Tombol Aksi */}
          {isEditing && (
              <div className={styles.actionButtons}>
                <button type="button" className={styles.cancelButton} onClick={handleCancelEdit} disabled={isSaving}>
                    <XCircle size={18} /> Batal
                </button>
                <button type="button" className={styles.saveButton} onClick={handleSubmit} disabled={isSaving}>
                    {isSaving ? "Menyimpan..." : <><Save size={18} /> Simpan Perubahan</>}
                </button>
              </div>
          )}
        </div>
      </div>
    </div>
  );
}
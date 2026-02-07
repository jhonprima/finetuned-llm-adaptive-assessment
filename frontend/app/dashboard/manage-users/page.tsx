"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAllStudentsApi } from '../../../lib/api';
import { UserPublic } from '../../../types/auth';
import { useAuth } from '../../../hooks/useAuth';
import { 
  Users, 
  BarChart as BarChartIcon, 
  Trash2, 
  Eye, 
  UserX, 
  UserCheck, 
  Search,
  MoreVertical,
  Mail,
  Shield
} from 'lucide-react';

import { 
    ResponsiveContainer, 
    BarChart, 
    CartesianGrid, 
    XAxis, 
    YAxis, 
    Tooltip, 
    Legend, 
    Bar,
    Cell
} from 'recharts';

export default function ManageStudentsPage() {
  const router = useRouter();
  const { user, isClient, isLoading: isAuthLoading } = useAuth();

  const [students, setStudents] = useState<UserPublic[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      const data: UserPublic[] = await getAllStudentsApi();
      setStudents(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Gagal memuat daftar mahasiswa.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isClient && user?.role === 'instructor') fetchStudents();
    if (isClient && user?.role === 'student') router.push('/dashboard');
  }, [isClient, user, router]);

  // Filter pencarian
  const filteredStudents = students.filter(s => 
    s.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleToggleStatus = (studentId: string, currentStatus: boolean) => {
    const action = currentStatus ? "Menonaktifkan" : "Mengaktifkan";
    if (confirm(`Apakah Anda yakin ingin ${action} akun ini?`)) {
      alert(`LOGIKA BACKEND: ${action} user ${studentId}`);
    }
  };

  const handleDeleteStudent = (studentId: string) => {
    if (confirm("⚠️ PERINGATAN: Menghapus mahasiswa akan menghapus seluruh data progresnya secara permanen. Lanjutkan?")) {
      alert(`LOGIKA HAPUS: Menghapus user ${studentId}`);
    }
  };

  if (!isClient || isAuthLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-grow text-primary" role="status"></div>
      </div>
    );
  }

  const chartData = [
    { name: 'Aktif', jumlah: students.length }, // Logika status bisa disesuaikan nanti
    { name: 'Total', jumlah: students.length },
  ];

  return (
    <div className="container-fluid py-4" style={{ backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
      
      {/* Header Section */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold text-dark mb-1">Manajemen Mahasiswa</h2>
          <p className="text-muted mb-0">Pantau progres dan kelola hak akses akun mahasiswa Anda.</p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-white border shadow-sm px-3" onClick={fetchStudents}>
            Refresh Data
          </button>
        </div>
      </div>

      <div className="row g-4">
        {/* Statistik Ringkas */}
        <div className="col-12 col-xl-4">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-4">
                <div className="p-3 bg-primary bg-opacity-10 rounded-3 text-primary me-3">
                  <BarChartIcon size={24} />
                </div>
                <h5 className="card-title mb-0 fw-bold">Ikhtisar Data</h5>
              </div>
              
              <div style={{ width: '100%', height: 250 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                    <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                    <Bar dataKey="jumlah" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index === 0 ? '#4f46e5' : '#818cf8'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 pt-3 border-top">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="text-muted small">Total Mahasiswa Terdaftar</span>
                  <span className="fw-bold">{students.length} Orang</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabel Mahasiswa */}
        <div className="col-12 col-xl-8">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-header bg-white border-0 p-4">
              <div className="row align-items-center g-3">
                <div className="col-md-6">
                   <h5 className="mb-0 fw-bold d-flex align-items-center">
                     <Users size={20} className="me-2 text-primary" />
                     Daftar Mahasiswa
                   </h5>
                </div>
                <div className="col-md-6">
                  <div className="input-group">
                    <span className="input-group-text bg-light border-0"><Search size={18} className="text-muted" /></span>
                    <input 
                      type="text" 
                      className="form-control bg-light border-0 shadow-none" 
                      placeholder="Cari nama atau email..." 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0 custom-table">
                  <thead className="bg-light">
                    <tr>
                      <th className="ps-4 py-3 text-muted fw-semibold small">MAHASISWA</th>
                      <th className="py-3 text-muted fw-semibold small">UID / ID</th>
                      <th className="py-3 text-muted fw-semibold small text-center">STATUS</th>
                      <th className="py-3 text-muted fw-semibold small text-end pe-4">AKSI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr><td colSpan={4} className="text-center py-5"><div className="spinner-border text-primary"></div></td></tr>
                    ) : filteredStudents.length === 0 ? (
                      <tr><td colSpan={4} className="text-center py-5 text-muted">Data tidak ditemukan.</td></tr>
                    ) : filteredStudents.map((s) => (
                      <tr key={s.user_id}>
                        <td className="ps-4 py-3">
                          <div className="d-flex align-items-center">
                            <div className="avatar-circle me-3 bg-soft-primary text-primary fw-bold">
                              {s.full_name.charAt(0)}
                            </div>
                            <div>
                              <div className="fw-bold text-dark">{s.full_name}</div>
                              <div className="text-muted small d-flex align-items-center">
                                <Mail size={12} className="me-1" /> {s.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3">
                          <code className="text-muted small px-2 py-1 bg-light rounded border-0">{s.user_id}</code>
                        </td>
                        <td className="py-3 text-center">
                          <span className="badge rounded-pill bg-success-soft text-success px-3 py-2">
                            Aktif
                          </span>
                        </td>
                        <td className="py-3 text-end pe-4">
                          <div className="d-flex justify-content-end gap-2">
                            <button 
                              className="btn btn-icon btn-light-primary" 
                              title="Lihat Profil & Progres"
                              onClick={() => router.push(`/dashboard/progress/${s.user_id}`)}
                            >
                              <Eye size={18} />
                            </button>
                            <button 
                              className="btn btn-icon btn-light-warning" 
                              title="Nonaktifkan Mahasiswa"
                              onClick={() => handleToggleStatus(s.user_id, true)}
                            >
                              <UserX size={18} />
                            </button>
                            <button 
                              className="btn btn-icon btn-light-danger" 
                              title="Hapus Permanen"
                              onClick={() => handleDeleteStudent(s.user_id)}
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="card-footer bg-white border-0 p-4">
              <p className="text-muted small mb-0">
                Menampilkan <strong>{filteredStudents.length}</strong> dari <strong>{students.length}</strong> total mahasiswa.
              </p>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .bg-soft-primary { background-color: rgba(79, 70, 229, 0.1); }
        .bg-success-soft { background-color: rgba(25, 135, 84, 0.1); }
        
        .avatar-circle {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.1rem;
        }

        .btn-icon {
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          border: none;
          transition: all 0.2s;
        }

        .btn-light-primary { background: #eef2ff; color: #4f46e5; }
        .btn-light-primary:hover { background: #4f46e5; color: white; }

        .btn-light-warning { background: #fffbeb; color: #d97706; }
        .btn-light-warning:hover { background: #d97706; color: white; }

        .btn-light-danger { background: #fef2f2; color: #dc2626; }
        .btn-light-danger:hover { background: #dc2626; color: white; }

        .custom-table tbody tr {
          transition: background-color 0.2s;
          border-bottom: 1px solid #f0f0f0;
        }

        .custom-table tbody tr:last-child { border-bottom: none; }
      `}</style>
    </div>
  );
}
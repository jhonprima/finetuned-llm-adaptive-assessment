"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from '../../../hooks/useAuth';
import TrainingVisualizer from "../../components/ai/TrainingVisualizer"; 
import { UploadCloud, FileJson, AlertCircle, Loader2, CheckCircle2, Trash2 } from 'lucide-react';

// --- UTILITY INDEXEDDB ---
// Fungsi untuk membuka koneksi database
const openDB = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open("AiTrainingDB", 1);
        request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains("logs")) {
                request.result.createObjectStore("logs", { keyPath: "id" });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

export default function AiMonitorPage() {
    const { user, isLoading: isAuthLoading } = useAuth();
    const [logs, setLogs] = useState<any[]>([]);
    const [fileName, setFileName] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isRestoring, setIsRestoring] = useState(true);

    // --- 1. LOAD DATA DARI INDEXEDDB SAAT MULAI ---
    useEffect(() => {
        const restoreData = async () => {
            try {
                const db = await openDB();
                const tx = db.transaction("logs", "readonly");
                const store = tx.objectStore("logs");
                const request = store.get("current_session");

                request.onsuccess = () => {
                    if (request.result) {
                        setLogs(request.result.data);
                        setFileName(request.result.fileName);
                    }
                    setIsRestoring(false);
                };
            } catch (e) {
                console.error("Gagal restore data dari IndexedDB", e);
                setIsRestoring(false);
            }
        };

        if (user) restoreData();
        else setIsRestoring(false);
    }, [user]);

    // --- 2. FUNGSI HAPUS DATA ---
    const clearData = async () => {
        try {
            const db = await openDB();
            const tx = db.transaction("logs", "readwrite");
            tx.objectStore("logs").delete("current_session");
            setLogs([]);
            setFileName(null);
        } catch (e) {
            setError("Gagal menghapus data.");
        }
    };

    // --- 3. FUNGSI PARSING & SIMPAN KE INDEXEDDB ---
    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setError(null);
        const reader = new FileReader();
        
        reader.onload = async (e) => {
            try {
                const content = e.target?.result as string;
                let parsedData: any[] = [];
                
                // Parse JSONL atau JSON Array
                const lines = content.trim().split('\n');
                parsedData = lines.map((line) => {
                    try { return JSON.parse(line); } catch { return null; }
                }).filter(item => item !== null);

                if (parsedData.length === 0) {
                    try {
                        const jsonArray = JSON.parse(content);
                        if (Array.isArray(jsonArray)) parsedData = jsonArray;
                    } catch { /* Fail silently */ }
                }

                if (parsedData.length > 0) {
                    parsedData.sort((a, b) => (a.step || 0) - (b.step || 0));
                    
                    // Simpan ke State
                    setLogs(parsedData);
                    setFileName(file.name);

                    // SIMPAN KE INDEXEDDB
                    const db = await openDB();
                    const tx = db.transaction("logs", "readwrite");
                    tx.objectStore("logs").put({
                        id: "current_session",
                        data: parsedData,
                        fileName: file.name,
                        updatedAt: new Date().toISOString()
                    });
                } else {
                    setError("Format file tidak valid.");
                }
            } catch (err) {
                setError("Gagal memproses file.");
            }
        };
        reader.readAsText(file);
    };

    // --- LOADING SCREEN ---
    if (isAuthLoading || isRestoring) {
        return (
            <div className="flex flex-col h-screen items-center justify-center bg-gray-50 gap-3">
                <Loader2 className="animate-spin text-indigo-600 w-10 h-10"/>
                <p className="text-gray-500 font-medium">Menyiapkan Database Monitor...</p>
            </div>
        );
    }

    if (!user) {
        return <div className="p-10 text-center text-red-500 font-bold">Akses Ditolak</div>;
    }

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-8 min-h-screen pb-20">
            {/* HEADER AREA */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div>
                    <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">AI Training Center 🧠</h1>
                    <p className="text-gray-500 text-sm mt-1">
                        Monitoring performa Fine-Tuning model Qwen-2.5 (Persistent Storage).
                    </p>
                </div>
                
                <div className="flex gap-3">
                    {logs.length > 0 && (
                        <button 
                            onClick={clearData}
                            className="flex items-center gap-2 px-4 py-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-xl text-sm font-bold transition"
                        >
                            <Trash2 size={18} /> Reset Data
                        </button>
                    )}

                    <div className="relative group">
                        <input 
                            type="file" 
                            accept=".json,.jsonl,.txt,.log" 
                            onChange={handleFileUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        <button className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white font-bold rounded-xl shadow-md hover:bg-indigo-700 transition-all transform active:scale-95">
                            <UploadCloud size={20} />
                            {logs.length > 0 ? "Ganti File Log" : "Upload File Log"}
                        </button>
                    </div>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-700 p-4 rounded-xl flex items-center gap-3 border border-red-200">
                    <AlertCircle size={20} /> 
                    <span className="font-medium">{error}</span>
                </div>
            )}

            {logs.length > 0 ? (
                <div className="animate-in fade-in duration-500 space-y-6">
                    <div className="flex items-center justify-between bg-green-50 text-green-800 px-4 py-2 rounded-xl border border-green-200">
                        <div className="flex items-center gap-2">
                            <FileJson size={18} />
                            <span className="text-sm font-medium">Sesi Aktif: <strong>{fileName}</strong></span>
                        </div>
                        <div className="flex items-center gap-2 text-xs font-bold bg-white px-2 py-1 rounded-md shadow-sm">
                            <CheckCircle2 size={14} className="text-green-600"/>
                            {logs.length} Data Points Terintegrasi
                        </div>
                    </div>
                    
                    <TrainingVisualizer data={logs} />
                </div>
            ) : (
                <div className="bg-white border-2 border-dashed border-gray-300 rounded-3xl h-[500px] flex flex-col items-center justify-center text-center p-8 transition-colors hover:border-indigo-400">
                    <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6">
                        <UploadCloud className="text-indigo-400" size={40} />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-800 mb-2">Siap untuk Monitoring</h3>
                    <p className="text-gray-500 max-w-md mx-auto mb-8 leading-relaxed">
                        Data log training Anda akan disimpan secara aman di database lokal browser menggunakan <strong>IndexedDB</strong>, sehingga grafik tidak akan hilang saat pindah halaman atau refresh.
                    </p>
                    
                    <div className="relative">
                        <input 
                            type="file" 
                            accept=".json,.jsonl,.txt,.log" 
                            onChange={handleFileUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <button className="px-8 py-3 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl shadow-sm hover:bg-gray-50 transition-all">
                            Pilih File Log Training
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}



































































































































































































































































































































































































































































































































































































































































































































































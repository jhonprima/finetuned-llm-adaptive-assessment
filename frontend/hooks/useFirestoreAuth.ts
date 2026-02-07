// File: src/hooks/useFirestoreAuth.ts

import { useEffect, useState } from 'react';
import { getAuth } from 'firebase/auth';
// [ASUMSI PATH] Import db yang diinisialisasi
import { db } from '../src/firebase/config'; 
import { useAuth } from './useAuth';

export const useFirestoreAuth = () => {
    const { user, isLoading } = useAuth();
    const [firestoreReady, setFirestoreReady] = useState(false);

    useEffect(() => {
        // [MODIFIKASI LOGIC]: Keluar jika masih loading, atau jika sudah siap, jangan ulangi.
        if (isLoading) return;
        if (firestoreReady) return; 

        // --- KASUS UTAMA: USER LOGIN ---
        if (user) {
            const auth = getAuth();
            
            // onIdTokenChanged akan memastikan token terbaru terpasang di klien Firestore.
            const unsubscribe = auth.onIdTokenChanged(async (currentUser) => {
                // Di sini, kita set true karena kita tahu status user sudah diperiksa.
                if (currentUser) {
                    setFirestoreReady(true);
                } else {
                    setFirestoreReady(true);
                }
            });
            
            // Set fallback cleanup
            return () => unsubscribe();

        } else {
            // --- KASUS USER TIDAK LOGIN / LOGOUT ---
            // Otentikasi selesai, tapi user tidak ada. Set status siap agar komponen TrainingMonitor bisa render
            // (Query akan gagal permission-denied, tapi bukan karena race condition)
            setFirestoreReady(true);
        }
        
    }, [isLoading, user, firestoreReady]); // Tambahkan firestoreReady ke dependencies

    // Kembalikan klien DB yang sudah siap dan status loading
    return { db: db, isReady: firestoreReady, isLoadingAuth: isLoading };
};
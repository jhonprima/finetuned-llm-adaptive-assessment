// File: frontend/app/ClientBootstrap.tsx
// File ini diperlukan agar JS Bootstrap (seperti dropdown) berfungsi
// di Next.js App Router
"use client";

import { useEffect } from 'react';

export default function ClientBootstrap() {
  useEffect(() => {
    // Memastikan JS Bootstrap diimpor hanya di sisi client
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  return null;
}
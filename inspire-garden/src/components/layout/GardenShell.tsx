// src/components/layout/GardenShell.tsx
'use client';

import { useState } from 'react';
import { TopNav } from './TopNav';

export function GardenShell({ children }: { children: React.ReactNode }) {
  const [feedModalOpen, setFeedModalOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(180deg, #faf6f0 0%, #f2e4da 100%)' }}>
      <TopNav onFeedClick={() => setFeedModalOpen(true)} />
      <main className="flex-1 relative">
        {children}
      </main>
    </div>
  );
}

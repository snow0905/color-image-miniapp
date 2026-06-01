// src/components/layout/TopNav.tsx
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';

const NAV_ITEMS = [
  { label: '问问花园', href: '/chat' },
  { label: '全部灵感', href: '/seeds' },
  { label: '待补水', href: '/watering' },
  { label: '花园回顾', href: '/review' },
];

interface TopNavProps {
  onFeedClick?: () => void;
}

export function TopNav({ onFeedClick }: TopNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/auth');
    router.refresh();
  };

  return (
    <nav className="sticky top-0 z-50 px-6 py-3 flex items-center justify-between"
      style={{ background: 'rgba(250, 246, 240, 0.6)', backdropFilter: 'blur(12px)' }}>
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 text-lg font-semibold text-[#69562c]">
        <span className="text-2xl">🪷</span>
        <span>灵感花园</span>
      </Link>

      {/* 中间导航 */}
      <div className="flex items-center gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative px-4 py-2 text-sm text-[#69562c] hover:text-[#947453] transition-colors"
            >
              {item.label}
              {isActive && (
                <motion.div
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-full"
                  style={{ background: 'rgba(242, 228, 218, 0.6)' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* 右侧 */}
      <div className="flex items-center gap-3">
        <motion.button
          whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(237, 114, 110, 0.3)' }}
          onClick={onFeedClick}
          className="px-5 py-2 text-sm font-medium text-white rounded-full transition-all"
          style={{ background: 'linear-gradient(135deg, #f2e4da 0%, #ed726e 100%)' }}
        >
          + 投喂新灵感
        </motion.button>
        <button
          onClick={handleLogout}
          className="w-8 h-8 rounded-full bg-[#d9b299]/30 flex items-center justify-center text-sm text-[#69562c] hover:bg-[#d9b299]/50 transition-colors"
        >
          👤
        </button>
      </div>
    </nav>
  );
}

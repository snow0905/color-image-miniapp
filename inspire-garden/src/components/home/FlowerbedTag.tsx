// src/components/home/FlowerbedTag.tsx
'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import type { GardenOverview } from '@/types';

interface FlowerbedTagProps {
  garden: GardenOverview;
  style?: React.CSSProperties;
}

export function FlowerbedTag({ garden, style }: FlowerbedTagProps) {
  return (
    <motion.div
      whileHover={{ y: -4, boxShadow: '0 0 24px rgba(229, 200, 114, 0.25)' }}
      style={style}
    >
      <Link
        href={`/garden/${garden.gardenId}`}
        className="block px-4 py-3 float-panel cursor-pointer transition-colors hover:bg-white/80"
      >
        <div className="flex items-center gap-2 mb-1">
          <span className="text-lg">{garden.icon}</span>
          <span className="text-sm font-medium text-[#69562c]">{garden.name}</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#947453]">
          <span>{garden.topicCount} 株主题植物</span>
          <span className="text-[#ed726e]">{garden.bloomingCount} 株开花</span>
        </div>
        <span className="text-xs text-[#d3a76d] mt-1 block">
          进入花园 →
        </span>
      </Link>
    </motion.div>
  );
}

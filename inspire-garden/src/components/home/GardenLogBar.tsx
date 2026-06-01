// src/components/home/GardenLogBar.tsx
'use client';

import { motion } from 'framer-motion';
import type { RecentItem } from '@/types';

interface GardenLogBarProps {
  recentSeeds: RecentItem[];
  recentBloomingTopics: RecentItem[];
  gardenReview: { label: string; count: number };
}

export function GardenLogBar({ recentSeeds, recentBloomingTopics, gardenReview }: GardenLogBarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="absolute bottom-0 left-0 right-0 z-20"
    >
      <div className="mx-6 mb-4 px-6 py-4 float-panel flex items-center gap-12">
        {/* 最近种下 */}
        <div className="flex-1">
          <h4 className="text-xs font-medium text-[#947453] mb-2 flex items-center gap-1">
            <span>🌱</span> 最近种下
          </h4>
          <div className="space-y-1">
            {recentSeeds.map((item, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-[#69562c]">{item.label}</span>
                <span className="text-xs text-[#947453]/60">{item.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 最近开花 */}
        <div className="flex-1">
          <h4 className="text-xs font-medium text-[#947453] mb-2 flex items-center gap-1">
            <span>🌸</span> 最近开花
          </h4>
          <div className="space-y-1">
            {recentBloomingTopics.map((item, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-[#69562c]">{item.label}</span>
                <span className="text-xs text-[#947453]/60">{item.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 花园回顾 */}
        <div className="flex-shrink-0 text-right">
          <h4 className="text-xs font-medium text-[#947453] mb-2 flex items-center gap-1 justify-end">
            <span>📊</span> 花园回顾
          </h4>
          <p className="text-sm text-[#69562c]">{gardenReview.label}</p>
          <p className="text-lg font-semibold text-[#e5c872]">
            收获 {gardenReview.count} 条新灵感
          </p>
        </div>
      </div>
    </motion.div>
  );
}

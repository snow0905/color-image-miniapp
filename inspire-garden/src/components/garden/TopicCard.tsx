// src/components/garden/TopicCard.tsx
'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import type { TopicCard as TopicCardType } from '@/types';

interface TopicCardProps {
  topic: TopicCardType;
  gardenId: string;
}

const STAGE_ICONS: Record<string, string> = {
  seed: '🌰', sprout: '🌱', growing: '🌿', bloom: '🌸', fruit: '🍎',
};

const STAGE_LABELS: Record<string, string> = {
  seed: '种子', sprout: '发芽', growing: '生长中', bloom: '开花', fruit: '结果',
};

export function TopicCard({ topic, gardenId }: TopicCardProps) {
  return (
    <motion.div whileHover={{ y: -4 }} className="float-panel p-5 cursor-pointer">
      <Link href={`/garden/${gardenId}/${topic.topicId}`}>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{STAGE_ICONS[topic.stage]}</span>
            <div>
              <h3 className="text-base font-medium text-[#69562c]">{topic.topicName}</h3>
              <p className="text-xs text-[#947453]">{topic.gardenName} · {STAGE_LABELS[topic.stage]}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-semibold text-[#e5c872]">{topic.growthScore}</div>
            <div className="text-xs text-[#947453]">生长值</div>
          </div>
        </div>

        <div className="w-full h-1.5 bg-[#f2e4da]/50 rounded-full mb-3 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${topic.growthScore}%` }}
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #e5c872, #d3a76d)' }}
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {topic.tags.map((tag) => (
            <span key={tag} className="capsule-tag">{tag}</span>
          ))}
          {topic.canHarvest && (
            <span className="capsule-tag" style={{ background: 'rgba(237, 114, 110, 0.15)', color: '#ed726e' }}>
              可采摘
            </span>
          )}
        </div>

        {topic.missingFields.length > 0 && (
          <p className="text-xs text-[#947453] mt-2">
            待补水：{topic.missingFields.join('、')}
          </p>
        )}
      </Link>
    </motion.div>
  );
}

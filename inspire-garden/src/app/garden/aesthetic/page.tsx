// src/app/garden/aesthetic/page.tsx
'use client';

import useSWR from 'swr';
import { TopicGrid } from '@/components/garden/TopicGrid';
import { GARDEN_CONFIG } from '@/lib/constants';
import type { Topic, TopicCard as TopicCardType } from '@/types';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function AestheticGardenPage() {
  const { data, error, isLoading } = useSWR('/api/garden/aesthetic', fetcher);
  const config = GARDEN_CONFIG.aesthetic;
  const topics: TopicCardType[] = (data?.topics ?? []).map((t: Topic) => ({
    topicId: t.id,
    topicName: t.topic_name,
    gardenName: config.name,
    plantFamily: config.plantFamily,
    stage: t.stage,
    seedCount: 0,
    growthScore: t.growth_score,
    tags: t.tags,
    missingFields: t.missing_fields,
    canHarvest: t.can_harvest,
  }));

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex items-center gap-3 mb-8">
        <span className="text-3xl">🎨</span>
        <div>
          <h1 className="text-2xl font-semibold text-[#69562c]">{config.name}</h1>
          <p className="text-sm text-[#947453]">{topics.length} 个主题植物</p>
        </div>
      </div>
      {isLoading && <div className="text-center py-12 text-[#947453]">正在加载花园...</div>}
      {error && <div className="text-center py-12 text-[#ed726e]">加载失败，请重试</div>}
      {!isLoading && !error && <TopicGrid topics={topics} gardenId="aesthetic" />}
    </div>
  );
}

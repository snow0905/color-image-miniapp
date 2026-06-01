// src/components/home/FeedModal.tsx
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Modal } from '@/components/ui/Modal';

type FeedTab = 'screenshot' | 'link' | 'text';
type FeedState = 'idle' | 'uploading' | 'analyzing' | 'classified' | 'saved';

interface FeedResult {
  gardenType: string;
  topicName: string;
  tags: string[];
  missingFields: string[];
}

const MOCK_RESULT: FeedResult = {
  gardenType: '旅行花园',
  topicName: '东京旅行树',
  tags: ['酒店', '女生独行', '交通便利'],
  missingFields: ['预算', '出行时间'],
};

interface FeedModalProps {
  open: boolean;
  onClose: () => void;
}

export function FeedModal({ open, onClose }: FeedModalProps) {
  const [tab, setTab] = useState<FeedTab>('text');
  const [textInput, setTextInput] = useState('');
  const [linkInput, setLinkInput] = useState('');
  const [state, setState] = useState<FeedState>('idle');
  const [result, setResult] = useState<FeedResult | null>(null);

  const handleSubmit = async () => {
    setState('uploading');
    await new Promise((r) => setTimeout(r, 600));
    setState('analyzing');
    await new Promise((r) => setTimeout(r, 1000));
    setState('classified');
    setResult(MOCK_RESULT);
    await new Promise((r) => setTimeout(r, 400));
    setState('saved');
  };

  const handleClose = () => {
    setState('idle');
    setResult(null);
    setTextInput('');
    setLinkInput('');
    onClose();
  };

  const tabs: { key: FeedTab; label: string; icon: string }[] = [
    { key: 'screenshot', label: '上传截图', icon: '📸' },
    { key: 'link', label: '粘贴链接', icon: '🔗' },
    { key: 'text', label: '输入文字', icon: '✏️' },
  ];

  return (
    <Modal open={open} onClose={handleClose} title="投喂新灵感 🌱">
      {state === 'idle' && (
        <>
          {/* Tab 切换 */}
          <div className="flex gap-2 mb-4">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-1 px-4 py-2 rounded-full text-sm transition-all ${
                  tab === t.key
                    ? 'bg-[#f2e4da] text-[#69562c] font-medium'
                    : 'text-[#947453] hover:bg-[#f2e4da]/30'
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {/* 输入区 */}
          {tab === 'screenshot' && (
            <div className="border-2 border-dashed border-[#d9b299]/30 rounded-xl p-8 text-center text-sm text-[#947453] cursor-pointer hover:border-[#e5c872]/50 transition-colors">
              📸 点击或拖拽上传截图
            </div>
          )}
          {tab === 'link' && (
            <input
              type="url"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              placeholder="粘贴链接..."
              className="w-full px-4 py-3 rounded-xl border border-[#d9b299]/30 bg-white/50 text-sm text-[#69562c] placeholder-[#947453]/50 focus:outline-none focus:ring-2 focus:ring-[#e5c872]/50"
            />
          )}
          {tab === 'text' && (
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="写下你想收藏的灵感..."
              rows={4}
              className="w-full px-4 py-3 rounded-xl border border-[#d9b299]/30 bg-white/50 text-sm text-[#69562c] placeholder-[#947453]/50 focus:outline-none focus:ring-2 focus:ring-[#e5c872]/50 resize-none"
            />
          )}

          <div className="flex justify-end mt-4">
            <button
              onClick={handleSubmit}
              className="px-6 py-2.5 text-sm font-medium text-white rounded-full"
              style={{ background: 'linear-gradient(135deg, #f2e4da 0%, #ed726e 100%)' }}
            >
              种下灵感 ✦
            </button>
          </div>
        </>
      )}

      {/* 识别结果 */}
      {state === 'saved' && result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-4"
        >
          <div className="text-4xl mb-3">🌱</div>
          <p className="text-base font-medium text-[#69562c] mb-1">我帮你种好啦</p>
          <p className="text-sm text-[#947453] mb-3">
            这条灵感已种进：{result.gardenType} &gt; {result.topicName}
          </p>
          <div className="flex justify-center gap-2 mb-3">
            {result.tags.map((tag) => (
              <span key={tag} className="capsule-tag">{tag}</span>
            ))}
          </div>
          {result.missingFields.length > 0 && (
            <p className="text-xs text-[#947453] mb-4">
              缺失信息：{result.missingFields.join('、')}
            </p>
          )}
          <div className="flex justify-center gap-3">
            <button className="px-4 py-2 text-sm rounded-full border border-[#d9b299]/30 text-[#69562c] hover:bg-[#f2e4da]/30 transition-colors">
              补充信息
            </button>
            <button className="px-4 py-2 text-sm rounded-full border border-[#d9b299]/30 text-[#69562c] hover:bg-[#f2e4da]/30 transition-colors">
              查看这株植物
            </button>
            <button onClick={handleClose} className="px-4 py-2 text-sm rounded-full text-white" style={{ background: 'linear-gradient(135deg, #f2e4da 0%, #ed726e 100%)' }}>
              继续投喂
            </button>
          </div>
        </motion.div>
      )}

      {/* 加载中 */}
      {(state === 'uploading' || state === 'analyzing' || state === 'classified') && (
        <div className="flex flex-col items-center py-8">
          <div className="text-3xl animate-bounce mb-3">🌱</div>
          <p className="text-sm text-[#947453]">
            {state === 'uploading' && '正在上传...'}
            {state === 'analyzing' && '正在分析灵感...'}
            {state === 'classified' && '识别完成，正在种入花园...'}
          </p>
        </div>
      )}
    </Modal>
  );
}

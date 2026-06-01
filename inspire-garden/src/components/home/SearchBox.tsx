// src/components/home/SearchBox.tsx
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

export function SearchBox() {
  const [query, setQuery] = useState('');

  const handleSearch = () => {
    if (!query.trim()) return;
    alert(`Mock 问问花园: "${query}"\n\n🌿 搜索结果：\n- 你在旅行花园有 3 个相关收藏\n- 美食花园有 1 个相关收藏`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 }}
      className="absolute top-28 left-6 z-10 flex items-center gap-2"
    >
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        placeholder="问问你的花园，比如：我之前存过哪些东京酒店？"
        className="w-96 px-5 py-3 bg-white/60 backdrop-blur-sm border border-[#d9b299]/20 rounded-full text-sm text-[#69562c] placeholder-[#947453]/50 focus:outline-none focus:ring-2 focus:ring-[#e5c872]/50"
      />
      <motion.button
        whileHover={{ scale: 1.05 }}
        onClick={handleSearch}
        className="px-5 py-3 text-sm font-medium text-white rounded-full"
        style={{ background: 'linear-gradient(135deg, #e5c872, #d3a76d)' }}
      >
        开始提问 ✦
      </motion.button>
    </motion.div>
  );
}

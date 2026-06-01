// src/app/auth/page.tsx
'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function AuthPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message);
      } else {
        router.push('/');
        router.refresh();
      }
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setError(error.message);
      } else {
        setError('注册成功！请检查邮箱确认链接（或已直接登录）。');
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #faf6f0 0%, #f2e4da 100%)' }}>
      <div className="w-full max-w-md p-8 bg-white/70 backdrop-blur-sm rounded-3xl shadow-sm">
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">🪷</div>
          <h1 className="text-2xl font-semibold text-[#69562c]">灵感花园</h1>
          <p className="text-sm text-[#947453] mt-1">
            {isLogin ? '欢迎回来，看看你的花园吧' : '种下第一颗灵感种子'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-[#69562c] mb-1">邮箱</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-[#d9b299]/30 bg-white/50 text-[#69562c] placeholder-[#947453]/50 focus:outline-none focus:ring-2 focus:ring-[#e5c872]/50"
              placeholder="your@email.com"
              required
            />
          </div>
          <div>
            <label className="block text-sm text-[#69562c] mb-1">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-[#d9b299]/30 bg-white/50 text-[#69562c] placeholder-[#947453]/50 focus:outline-none focus:ring-2 focus:ring-[#e5c872]/50"
              placeholder="至少 6 位"
              required
              minLength={6}
            />
          </div>

          {error && (
            <p className="text-sm text-[#ed726e] bg-[#f2e4da]/50 px-4 py-2 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full font-medium text-white transition-all duration-300 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #f2e4da 0%, #ed726e 100%)' }}
          >
            {loading ? '...' : isLogin ? '进入花园' : '注册'}
          </button>
        </form>

        <p className="text-center text-sm text-[#947453] mt-6">
          {isLogin ? '还没有花园？' : '已经有花园了？'}
          <button
            onClick={() => { setIsLogin(!isLogin); setError(''); }}
            className="ml-1 text-[#ed726e] hover:underline"
          >
            {isLogin ? '创建一个' : '去登录'}
          </button>
        </p>
      </div>
    </div>
  );
}

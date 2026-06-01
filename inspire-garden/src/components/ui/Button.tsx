// src/components/ui/Button.tsx
import { motion } from 'framer-motion';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost';
  icon?: ReactNode;
  children: ReactNode;
}

export function Button({ variant = 'primary', icon, children, className = '', ...props }: ButtonProps) {
  const base = 'inline-flex items-center gap-2 text-sm font-medium transition-all duration-200';
  const variants = {
    primary: 'px-5 py-2.5 text-white rounded-full',
    ghost: 'px-4 py-2 text-[#69562c] hover:bg-[#f2e4da]/50 rounded-full',
  };

  if (variant === 'primary') {
    return (
      <motion.button
        whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(237, 114, 110, 0.3)' }}
        className={`${base} ${variants.primary} ${className}`}
        style={{ background: 'linear-gradient(135deg, #f2e4da 0%, #ed726e 100%)' }}
        {...(props as any)}
      >
        {icon}{children}
      </motion.button>
    );
  }

  return (
    <button className={`${base} ${variants.ghost} ${className}`} {...props}>
      {icon}{children}
    </button>
  );
}

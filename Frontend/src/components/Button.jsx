import React from 'react';
import { motion } from 'framer-motion';

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  icon: Icon,
  disabled = false,
  onClick,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-semibold disabled:opacity-50 disabled:pointer-events-none rounded-xl transition-colors duration-150';

  const sizeStyles = {
    sm: 'text-xs px-3 py-1.5 gap-1.5 h-8',
    md: 'text-sm px-4 py-2 gap-2 h-10',
    lg: 'text-sm sm:text-base px-5 py-2.5 gap-2.5 h-12',
  };

  const variantStyles = {
    primary: 'bg-[#06B6D4] text-white hover:bg-[#0891B2] shadow-sm hover:shadow-[0_4px_16px_rgba(6,182,212,0.35)] border border-transparent',
    secondary: 'bg-white text-[#0F172A] border border-[#06B6D4]/50 hover:bg-[#ECFEFF] hover:border-[#06B6D4] shadow-xs',
    alpine: 'bg-[#10B981] text-white hover:bg-[#059669] shadow-sm border border-transparent',
    ghost: 'bg-transparent text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] border border-transparent',
    destructive: 'bg-[#FDF2F2] text-[#C53030] border border-[#FECACA] hover:bg-[#C53030] hover:text-white',
  };

  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" />}
      {children}
    </motion.button>
  );
};

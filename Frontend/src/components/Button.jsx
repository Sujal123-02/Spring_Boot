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
  const baseStyles = 'inline-flex items-center justify-center font-semibold disabled:opacity-50 disabled:pointer-events-none rounded-full transition-colors duration-150';

  const sizeStyles = {
    sm: 'text-xs px-4 py-1.5 gap-1.5 h-8',
    md: 'text-sm px-5 py-2 gap-2 h-10',
    lg: 'text-sm sm:text-base px-6 py-2.5 gap-2.5 h-12',
  };

  const variantStyles = {
    primary: 'bg-[#1A1816] text-white hover:bg-[#2C2825] border border-transparent',
    secondary: 'bg-white text-[#1A1816] border border-[#1A1816]/20 hover:bg-[#EFECE6]',
    alpine: 'bg-[#00A8C6] text-white hover:bg-[#0090AA] border border-transparent',
    ghost: 'bg-transparent text-[#5C564E] hover:text-[#1A1816] hover:bg-[#EFECE6] border border-transparent',
    destructive: 'bg-[#FDF2F2] text-[#C53030] border border-transparent hover:bg-[#C53030] hover:text-white',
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

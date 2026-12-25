import React from 'react';
import { motion } from 'motion/react';
import { soundManager } from '../services/soundManager';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  className = '', 
  onClick,
  style,
  ...props 
}) => {
  const hasPadding = className.includes('p-') || className.includes('py-') || className.includes('px-') || className.includes('h-');
  const hasTextSize = className.includes('text-');
  const sizeStyles = `${hasPadding ? '' : 'py-3 px-6'} ${hasTextSize ? '' : 'text-lg'}`;
  const baseStyles = `themed-game-btn relative font-bold uppercase transition-all active:top-[2px] tracking-wider overflow-hidden ${sizeStyles}`;

  const shadowStyle = "shadow-[4px_4px_0_0_#000000]";
  const borderStyle = "border-2 border-black";

  const variants = {
    primary: "bg-cyan-500 text-black hover:bg-cyan-400 hover:text-white",
    secondary: "bg-gray-200 text-black hover:bg-white",
    danger: "bg-red-600 text-white hover:bg-red-500",
    success: "bg-green-500 text-black hover:bg-green-400"
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      soundManager.playButtonSound();
      if (onClick) onClick(e);
  };

  return (
    <motion.button 
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      data-variant={variant}
      className={`${baseStyles} ${shadowStyle} ${borderStyle} ${variants[variant]} ${className}`}
      style={{ borderRadius: 'var(--ui-btn-radius, 0px)', ...style }}
      onClick={handleClick}
      {...(props as any)}
    >
        {/* Subtle inner bevel highlight */}
        <div
            className="absolute inset-0 border border-white/15 pointer-events-none"
            style={{ borderRadius: 'inherit' }}
        ></div>
      <span className="relative z-10 inline-flex items-center justify-center gap-1.5">{children}</span>
    </motion.button>
  );
};

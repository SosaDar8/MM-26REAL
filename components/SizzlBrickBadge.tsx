import React, { useEffect, useState } from 'react';
import { SizzlBrickAvatar } from './SizzlBrickAvatar';
import {
  SizzlBrickAccountState,
  isCreatorAccount,
  sizzlbrickAccount,
} from '../services/sizzlbrickAccount';

interface SizzlBrickBadgeProps {
  onClick?: () => void;
  unreadCount?: number;
  compact?: boolean;
  className?: string;
}

export const SizzlBrickBadge: React.FC<SizzlBrickBadgeProps> = ({
  onClick,
  unreadCount = 0,
  compact = false,
  className = '',
}) => {
  const [account, setAccount] = useState<SizzlBrickAccountState>(() => sizzlbrickAccount.getSnapshot());

  useEffect(() => {
    return sizzlbrickAccount.subscribe(setAccount);
  }, []);

  const handleOpen = () => {
    if (onClick) {
      onClick();
    } else {
      window.dispatchEvent(new CustomEvent('mf-open-account'));
    }
  };

  const isGuest = account.status !== 'ACCOUNT';
  const isCreator = isCreatorAccount(account.email);

  return (
    <button
      type="button"
      onClick={handleOpen}
      className={`relative flex items-center gap-2.5 bg-slate-900/90 hover:bg-slate-800 border ${
        isCreator
          ? 'border-amber-400 shadow-[0_0_14px_rgba(250,204,21,0.35)]'
          : isGuest
          ? 'border-slate-600 hover:border-amber-400/70'
          : 'border-cyan-500/70 hover:border-cyan-300'
      } rounded-xl px-2.5 py-1.5 text-left transition-colors cursor-pointer backdrop-blur-sm max-w-[260px] ${className}`}
      title={
        isGuest
          ? 'Guest Mode · Click to Upgrade to a SizzlBrick Account'
          : `SizzlBrick Account: @${account.username}`
      }
    >
      <SizzlBrickAvatar
        photoURL={account.photoURL}
        displayName={account.displayName}
        sizeClass={compact ? 'w-8 h-8' : 'w-9 h-9'}
        borderClass={isCreator ? 'border-2 border-amber-400' : isGuest ? 'border border-slate-500' : 'border-2 border-cyan-400'}
      />
      {!compact && (
        <div className="min-w-0 pr-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-white truncate max-w-[125px]">
              {account.displayName}
            </span>
            {isCreator && <span className="text-amber-400 text-xs shrink-0" title="Studio Creator">👑</span>}
          </div>
          <div className="flex items-center gap-1 text-[10px] font-mono text-slate-300 truncate">
            <span className="truncate">@{account.username}</span>
            <span aria-hidden="true">·</span>
            <span className={isGuest ? 'text-amber-300 font-bold' : 'text-cyan-300 font-bold'}>
              {isGuest ? 'Guest · Upgrade' : 'SizzlBrick'}
            </span>
          </div>
        </div>
      )}
      {unreadCount > 0 && (
        <span className="ml-auto bg-red-600 text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full border border-slate-950">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  );
};

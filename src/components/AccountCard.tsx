import React, { useState } from 'react';
import { Heart, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { calcDiscountPct, formatVnd } from '../lib/api';
import type { GameAccountPublic } from '../types';

interface AccountCardProps {
  account: GameAccountPublic;
  showFlashProgress?: boolean;
  compact?: boolean;
}

export function AccountCard({ account, showFlashProgress = false, compact = false }: AccountCardProps) {
  const { navigate, wishlist, toggleWishlist } = useStore();
  const [imgErr, setImgErr] = useState(false);
  const isWished = wishlist.includes(account.id);
  const discountPct = calcDiscountPct(account.originalPrice, account.price);
  const isSold = account.status === 'sold';

  const stockLeft = account.flashStockLeft ?? 1;
  const stockTotal = account.flashStockTotal ?? 3;
  const stockPct = Math.min(100, Math.max(12, Math.round((stockLeft / stockTotal) * 100)));

  return (
    <article
      onClick={() => navigate(`/account/${account.id}`)}
      className={`group relative rounded-xl glass-panel glass-panel-hover overflow-hidden flex flex-col cursor-pointer ${
        compact ? 'w-[285px] sm:w-[305px] shrink-0' : 'w-full'
      } ${isSold ? 'opacity-65' : ''}`}
    >
      {/* Media frame 4:3 */}
      <div className="relative aspect-[4/3] w-full bg-[#111622] overflow-hidden">
        {!imgErr && account.images[0] ? (
          <img
            src={account.images[0]}
            alt={account.title}
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#161C2B] to-[#0D111A] p-4 text-center">
            <span className="font-mono text-sm text-[#E5B84B]">{account.code}</span>
            <span className="text-xs text-slate-400 mt-1">{account.game}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#090B10]/90 via-[#090B10]/20 to-transparent" />

        {/* Top overlay row: code + discount / wishlist */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold tracking-wide text-[#FFE7A8] bg-[#090B10]/80 backdrop-blur-md px-2.5 py-1 rounded-md border border-[#E5B84B]/30">
            {account.code}
          </span>
          <div className="flex items-center gap-1.5">
            {discountPct > 0 && !isSold && (
              <span className="font-mono text-xs font-semibold text-white bg-rose-600/90 px-2 py-1 rounded-md">
                -{discountPct}%
              </span>
            )}
            <button
              type="button"
              aria-label={isWished ? 'Bỏ yêu thích' : 'Lưu yêu thích'}
              onClick={(e) => {
                e.stopPropagation();
                toggleWishlist(account.id);
              }}
              className={`w-8 h-8 rounded-md backdrop-blur-md flex items-center justify-center border transition-colors cursor-pointer ${
                isWished
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-400'
                  : 'bg-[#090B10]/70 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${isWished ? 'fill-rose-400' : ''}`} />
            </button>
          </div>
        </div>

        {isSold && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
            <span className="font-display font-bold tracking-wider text-sm text-white border border-white/30 bg-black/75 px-4 py-1.5 rounded-md">
              ĐÃ BÁN
            </span>
          </div>
        )}

        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-slate-300">
          <span className="font-medium text-white/90 truncate">{account.game}</span>
          <span className="text-[#E5B84B] font-medium truncate ml-2">{account.rank}</span>
        </div>
      </div>

      {/* Content body */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <h3 className="font-display font-semibold text-[15px] leading-snug text-[#F4F6FA] line-clamp-2 group-hover:text-[#FFE7A8] transition-colors">
            {account.title}
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
            {account.highlights.slice(0, 3).map((tag, idx) => (
              <React.Fragment key={tag}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span>{tag}</span>
              </React.Fragment>
            ))}
          </div>
        </div>

        {showFlashProgress && !isSold && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-amber-300/90 font-medium">Giờ Vàng</span>
              <span className="font-mono tabular-nums text-slate-400">
                Còn {stockLeft}/{stockTotal}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#E5B84B] to-rose-500"
                style={{ width: `${stockPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="pt-2.5 border-t border-white/8 flex items-end justify-between gap-2">
          <div>
            {account.originalPrice > account.price && (
              <div className="font-mono tabular-nums text-xs text-slate-500 line-through">
                {formatVnd(account.originalPrice)}
              </div>
            )}
            <div className="font-mono tabular-nums text-lg font-bold text-[#E5B84B]">
              {formatVnd(account.price)}
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium whitespace-nowrap">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{account.cleanInfo ? 'Trắng TT' : 'Bảo hành'}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Flame,
  Gift,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { AccountCard } from '../components/AccountCard';
import { HorizontalRail } from '../components/HorizontalRail';
import { useStore } from '../context/StoreContext';
import { calcDiscountPct, formatVnd, timeAgoVi } from '../lib/api';
import type { AccountSegment } from '../types';

function useCountdown(targetIso: string | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const diff = Math.max(0, (targetIso ? new Date(targetIso).getTime() : now) - now);
  const h = Math.floor(diff / 3600_000);
  const m = Math.floor((diff % 3600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1000);
  return { h, m, s };
}

export function HomePage() {
  const { data, navigate } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const [topTab, setTopTab] = useState<'weekly' | 'monthly'>('weekly');
  const [accSegment, setAccSegment] = useState<'all' | AccountSegment>('all');
  const touchStartX = useRef<number | null>(null);

  const banners = data?.banners || [];
  const flashCountdown = useCountdown(data?.flashSale?.endsAt);

  useEffect(() => {
    if (banners.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 6200);
    return () => window.clearInterval(id);
  }, [banners.length]);

  const availableAccounts = useMemo(
    () => (data?.accounts || []).filter((a) => a.status === 'available'),
    [data?.accounts]
  );

  const flashAccounts = useMemo(
    () => availableAccounts.filter((a) => a.flashSale),
    [availableAccounts]
  );

  const filteredSegmentAccounts = useMemo(() => {
    if (accSegment === 'all') return availableAccounts;
    return availableAccounts.filter((a) => a.segment === accSegment);
  }, [availableAccounts, accSegment]);

  const boostingServices = useMemo(
    () => (data?.services || []).filter((s) => s.kind === 'boosting'),
    [data?.services]
  );

  const topupAndKeyServices = useMemo(
    () => (data?.services || []).filter((s) => s.kind === 'topup' || s.kind === 'key'),
    [data?.services]
  );

  if (!data) return null;

  const activeSlide = banners[slideIdx % Math.max(1, banners.length)];
  const topList = topTab === 'weekly' ? data.topWeekly || [] : data.topMonthly || [];
  const topRewards = data.topRewards || [];

  const goSlide = (dir: -1 | 1) => {
    if (banners.length <= 1) return;
    setSlideIdx((prev) => (prev + dir + banners.length) % banners.length);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-6 space-y-12 pb-8">
      {/* 1. HERO: 68% Banner Slider + 32% Top Nạp */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Cinematic Banner Slider (~68% = 8 cols) */}
        <div
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const delta = e.changedTouches[0].clientX - touchStartX.current;
            if (delta > 45) goSlide(-1);
            else if (delta < -45) goSlide(1);
            touchStartX.current = null;
          }}
          className="lg:col-span-8 relative rounded-2xl overflow-hidden border border-white/10 bg-[#111622] min-h-[340px] sm:min-h-[430px] lg:min-h-[465px] group"
        >
          {activeSlide && (
            <>
              <img
                key={activeSlide.id}
                src={activeSlide.image}
                alt={activeSlide.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover absolute inset-0 transition-opacity duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#090B10]/95 via-[#090B10]/65 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090B10]/90 via-transparent to-transparent" />

              <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-9 lg:p-11 max-w-2xl">
                <div className="text-xs sm:text-sm font-medium text-[#FFE7A8] tracking-wide mb-2">
                  {activeSlide.eyebrow}
                </div>
                <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-[42px] leading-[1.12] text-white">
                  {activeSlide.title}
                </h1>
                <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                  {activeSlide.subtitle}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(activeSlide.ctaRoute || '/accounts')}
                    className="btn-shimmer px-6 py-3 rounded-xl bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-semibold text-sm flex items-center gap-2 shadow-lg shadow-[#E5B84B]/20 cursor-pointer"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/topup')}
                    className="px-5 py-3 rounded-xl glass-panel border border-white/15 text-white hover:border-[#E5B84B]/40 text-sm font-medium cursor-pointer"
                  >
                    Nạp Bank VietQR 0%
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Glass Navigation Arrows */}
          {banners.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => goSlide(-1)}
                aria-label="Slide trước"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full glass-panel flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => goSlide(1)}
                aria-label="Slide tiếp theo"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full glass-panel flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              {/* Dynamic Pagination Dots */}
              <div className="absolute bottom-4 right-6 z-20 flex items-center gap-2">
                {banners.map((b, i) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setSlideIdx(i)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      i === slideIdx % banners.length ? 'w-7 bg-[#E5B84B]' : 'w-2 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Right: Top Nạp Leaderboard (~32% = 4 cols) */}
        <aside className="lg:col-span-4 rounded-2xl glass-panel border border-white/10 p-5 flex flex-col justify-between min-h-[430px] lg:max-h-[465px]">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-white/8">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#E5B84B]" />
                <h2 className="font-display font-bold text-base text-white">Bảng Xếp Hạng Top Nạp</h2>
              </div>
              <div className="flex items-center p-0.5 rounded-lg bg-white/[0.05] border border-white/10">
                <button
                  type="button"
                  onClick={() => setTopTab('weekly')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    topTab === 'weekly' ? 'bg-[#E5B84B] text-[#090B10]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Top Tuần
                </button>
                <button
                  type="button"
                  onClick={() => setTopTab('monthly')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    topTab === 'monthly' ? 'bg-[#E5B84B] text-[#090B10]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Top Tháng
                </button>
              </div>
            </div>

            {/* Top 1-2-3 Rewards Summary */}
            <div className="mt-3 p-3 rounded-xl bg-[#E5B84B]/[0.07] border border-[#E5B84B]/20 space-y-1">
              <div className="text-[11px] font-semibold text-[#FFE7A8]">Phần thưởng đua {topTab === 'weekly' ? 'Top Tuần' : 'Top Tháng'}</div>
              {topRewards.slice(0, 3).map((r) => (
                <div key={r.rank} className="text-xs text-slate-300 flex items-center gap-2">
                  <span className="font-mono font-bold text-[#E5B84B] w-9 shrink-0">Top {r.rank}</span>
                  <span className="truncate">{topTab === 'weekly' ? r.weeklyReward : r.monthlyReward}</span>
                </div>
              ))}
            </div>

            {/* Scrollable Leaderboard */}
            <div className="mt-3 space-y-2 max-h-[195px] overflow-y-auto pr-1">
              {topList.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">Chưa có dữ liệu đua Top kỳ này.</div>
              ) : (
                topList.map((entry, idx) => {
                  const rank = idx + 1;
                  const rankGlow =
                    rank === 1
                      ? 'bg-[#E5B84B]/15 border-[#E5B84B]/45 text-[#FFE7A8]'
                      : rank === 2
                        ? 'bg-slate-300/10 border-slate-300/35 text-slate-200'
                        : rank === 3
                          ? 'bg-amber-700/15 border-amber-600/35 text-amber-300'
                          : 'bg-white/[0.03] border-white/6 text-slate-300';
                  return (
                    <div
                      key={`${entry.usernameMasked}_${idx}`}
                      className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-2 ${rankGlow}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-md bg-black/35 flex items-center justify-center font-mono text-xs font-bold shrink-0">
                          {rank <= 3 ? <Crown className="w-3.5 h-3.5" /> : rank}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">{entry.usernameMasked}</div>
                          <div className="text-[11px] text-slate-400">VIP {entry.vipLevel}</div>
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-bold text-[#FFE7A8] shrink-0">
                        {formatVnd(entry.totalAmount)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/topup')}
            className="btn-shimmer mt-3 w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-bold text-sm cursor-pointer"
          >
            Nạp Ngay Đua Top
          </button>
        </aside>
      </section>

      {/* 2. MARQUEE PROMO STRIP */}
      {data.brand.marqueeItems.length > 0 && (
        <div className="rounded-xl glass-panel border border-white/8 overflow-hidden py-2.5 px-3 flex items-center gap-3">
          <span className="shrink-0 text-xs font-bold text-[#E5B84B] flex items-center gap-1.5 pr-3 border-r border-white/10">
            <Flame className="w-4 h-4" />
            <span>Tin Nóng</span>
          </span>
          <div className="overflow-hidden flex-1">
            <div className="animate-marquee gap-10 text-xs sm:text-sm text-slate-200">
              {[...data.brand.marqueeItems, ...data.brand.marqueeItems].map((msg, i) => (
                <span key={i} className="whitespace-nowrap flex items-center gap-3">
                  <span>{msg}</span>
                  <span className="text-[#E5B84B]/50">·</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. FLASH SALE — GIỜ VÀNG GIÁ SỐC */}
      {data.flashSale?.active && flashAccounts.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2.5">
                <Zap className="w-6 h-6 text-[#E5B84B]" />
                <h2 className="font-display font-bold text-2xl text-white">{data.flashSale.title}</h2>
              </div>
              <div className="flex items-center gap-1.5 font-mono tabular-nums text-sm">
                <Clock className="w-4 h-4 text-rose-400 mr-1" />
                {[flashCountdown.h, flashCountdown.m, flashCountdown.s].map((val, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <span className="text-slate-500">:</span>}
                    <span className="px-2 py-1 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-300 font-bold">
                      {String(val).padStart(2, '0')}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/accounts?sort=discount')}
              className="text-sm font-medium text-[#E5B84B] hover:text-[#FFE7A8] flex items-center gap-1.5 cursor-pointer"
            >
              <span>Xem tất cả ưu đãi</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <HorizontalRail>
            {flashAccounts.map((acc) => (
              <AccountCard key={acc.id} account={acc} showFlashProgress compact />
            ))}
          </HorizontalRail>
        </section>
      )}

      {/* 4A. DEDICATED ZONE 1: KHU BÁN ACC GAME */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#E5B84B]">Mua trực tiếp · Nhận tài khoản 0 giây</div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">Kho Tài Khoản Game Tuyển Chọn</h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center p-1 rounded-xl bg-white/[0.04] border border-white/8 overflow-x-auto no-scrollbar">
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'vip', label: 'Acc VIP Chọn Lọc' },
                { id: 'sale', label: 'Acc Siêu Sale' },
                { id: 'clean', label: 'Trắng Thông Tin' },
                { id: 'random', label: 'Túi Mù / Random' },
              ].map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setAccSegment(seg.id as 'all' | AccountSegment)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    accSegment === seg.id
                      ? 'bg-[#E5B84B] text-[#090B10]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {seg.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate('/accounts')}
              className="text-sm font-medium text-[#E5B84B] hover:text-[#FFE7A8] flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <HorizontalRail>
          {filteredSegmentAccounts.map((acc) => (
            <AccountCard key={acc.id} account={acc} compact />
          ))}
        </HorizontalRail>
      </section>

      {/* 4B. DEDICATED ZONE 2: KHU DỊCH VỤ CÀY THUÊ CHUYÊN NGHIỆP */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#E5B84B]">Đánh tay 100% · Theo dõi tiến độ trực tiếp</div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
              Dịch Vụ Cày Thuê Chuyên Nghiệp
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/boosting')}
            className="text-sm font-medium text-[#E5B84B] hover:text-[#FFE7A8] flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <HorizontalRail>
          {boostingServices.map((srv) => {
            const pct = calcDiscountPct(srv.originalPrice || 0, srv.price);
            return (
              <div
                key={srv.id}
                onClick={() => navigate(`/boosting?service=${srv.id}`)}
                className="w-[300px] sm:w-[325px] shrink-0 rounded-xl glass-panel glass-panel-hover overflow-hidden flex flex-col cursor-pointer"
              >
                <div className="relative aspect-[16/10] bg-[#111622] overflow-hidden">
                  <img
                    src={srv.image}
                    alt={srv.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090B10]/90 via-black/25 to-transparent" />
                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#FFE7A8]">{srv.zone}</span>
                    <span className="text-slate-300">{srv.game}</span>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-display font-semibold text-base text-white line-clamp-2">{srv.title}</h3>
                    <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">{srv.subtitle}</p>
                  </div>
                  <div className="pt-3 border-t border-white/8 flex items-end justify-between">
                    <div>
                      <div className="text-[11px] text-slate-400">Dự kiến: {srv.estimatedTime}</div>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="font-mono tabular-nums text-lg font-bold text-[#E5B84B]">
                          {formatVnd(srv.price)}
                        </span>
                        {pct > 0 && srv.originalPrice && (
                          <span className="font-mono tabular-nums text-xs text-slate-500 line-through">
                            {formatVnd(srv.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-white/[0.06] text-xs font-semibold text-white">
                      Đặt ngay
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </HorizontalRail>
      </section>

      {/* 4C. DEDICATED ZONE 3: NẠP GAME & KHO KEY GIAO NGAY 0 GIÂY */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#E5B84B]">Robux · Quân Huy · Kim Cương · UC · Code 0 Giây</div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
              Nạp Game & Kho Key Bản Quyền Tự Động
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/topup-game')}
            className="text-sm font-medium text-[#E5B84B] hover:text-[#FFE7A8] flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <HorizontalRail>
          {topupAndKeyServices.map((srv) => (
            <div
              key={srv.id}
              onClick={() => navigate(`/topup-game?service=${srv.id}`)}
              className="w-[295px] sm:w-[320px] shrink-0 rounded-xl glass-panel glass-panel-hover p-4 flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#FFE7A8] font-medium flex items-center gap-1.5">
                    {srv.kind === 'key' ? <KeyRound className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
                    <span>{srv.kind === 'key' ? 'Kho Key 0 Giây' : srv.game}</span>
                  </span>
                  <span className="text-slate-400">
                    {srv.kind === 'key' ? `Còn ${srv.keyStockCount ?? 0} mã` : srv.estimatedTime}
                  </span>
                </div>
                <h3 className="font-display font-semibold text-base text-white leading-snug">{srv.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{srv.subtitle}</p>
              </div>

              <div className="pt-3 border-t border-white/8 flex items-center justify-between">
                <div>
                  {srv.originalPrice && srv.originalPrice > srv.price && (
                    <div className="font-mono tabular-nums text-xs text-slate-500 line-through">
                      {formatVnd(srv.originalPrice)}
                    </div>
                  )}
                  <div className="font-mono tabular-nums text-lg font-bold text-[#E5B84B]">
                    {formatVnd(srv.price)}
                  </div>
                </div>
                <span className="px-3.5 py-2 rounded-lg bg-[#E5B84B]/15 border border-[#E5B84B]/35 text-xs font-semibold text-[#FFE7A8]">
                  {srv.kind === 'key' ? 'Nhận Key Ngay' : 'Nạp Ngay'}
                </span>
              </div>
            </div>
          ))}
        </HorizontalRail>
      </section>

      {/* 4D. DEDICATED ZONE 4: MINI-GAME NHÂN PHẨM */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#E5B84B]">Minh bạch · Trúng thưởng cộng ví ngay</div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
              Khu Mini-Game Nhân Phẩm
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/minigame')}
            className="text-sm font-medium text-[#E5B84B] hover:text-[#FFE7A8] flex items-center gap-1 cursor-pointer"
          >
            <span>Vào khu Mini-Game</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              title: 'Vòng Quay Siêu Cấp 60FPS',
              desc: 'Cơ hội nổ Jackpot +500.000đ tiền ví, Acc VIP Random & Voucher giảm 15%.',
              cta: 'Quay Ngay',
              mode: 'wheel',
              icon: Sparkles,
            },
            {
              title: 'Mở Rương Kho Báu Hoàng Kim',
              desc: 'Chọn 1 trong 3 rương cổ vật để mở kho báu xu thưởng, số dư hoặc Acc VIP.',
              cta: 'Mở Rương',
              mode: 'chest',
              icon: Gift,
            },
            {
              title: 'Lật Thẻ Trúng Acc VIP',
              desc: 'Lật thẻ bí ẩn nhận ngay tài khoản trắng thông tin hoặc hoàn tiền tức thì.',
              cta: 'Lật Thẻ Ngay',
              mode: 'card',
              icon: Swords,
            },
          ].map((g) => {
            const Icon = g.icon;
            return (
              <div
                key={g.mode}
                onClick={() => navigate(`/minigame?mode=${g.mode}`)}
                className="rounded-2xl glass-panel glass-panel-hover p-6 flex flex-col justify-between gap-5 cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-[#E5B84B]/15 border border-[#E5B84B]/30 flex items-center justify-center text-[#FFE7A8]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-white">{g.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{g.desc}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/8 text-sm">
                  <span className="font-mono tabular-nums text-xs text-slate-400">
                    {formatVnd(data.system.wheelSpinCost)} / lượt
                  </span>
                  <span className="font-semibold text-[#E5B84B] flex items-center gap-1">
                    <span>{g.cta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. TRUST STATS & VERIFIED 5-STAR REVIEWS */}
      <section className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Thành Viên Tin Dùng', value: (data.stats?.members || 48625).toLocaleString('vi-VN') + '+' },
            { label: 'Giao Dịch Thành Công', value: (data.stats?.transactions || 164915).toLocaleString('vi-VN') + '+' },
            { label: 'Tỷ Lệ Hài Lòng Thực Tế', value: `${data.stats?.satisfaction || 99.9}%` },
            { label: 'Hỗ Trợ Bảo Hành 1 Đổi 1', value: '24 / 7' },
          ].map((st) => (
            <div key={st.label} className="rounded-xl glass-panel p-5 border border-white/8">
              <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#FFE7A8]">{st.value}</div>
              <div className="text-xs sm:text-sm text-slate-400 mt-1">{st.label}</div>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl sm:text-2xl text-white">
              Đánh Giá 5 Sao Đã Xác Thực Từ Khách Hàng
            </h2>
            <span className="text-xs text-emerald-400 flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>Xác thực từ đơn hàng thật</span>
            </span>
          </div>

          <HorizontalRail>
            {(data.reviews || []).map((rev) => (
              <div
                key={rev.id}
                className="w-[315px] sm:w-[350px] shrink-0 rounded-xl glass-panel p-5 border border-white/8 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-[#E5B84B]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#E5B84B]" />
                      ))}
                    </div>
                    <span className="text-xs text-slate-500">{timeAgoVi(rev.createdAt)}</span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>
                </div>
                <div className="pt-3 border-t border-white/8 text-xs">
                  <div className="font-semibold text-white">{rev.username}</div>
                  <div className="text-slate-400 truncate mt-0.5">{rev.itemLabel}</div>
                </div>
              </div>
            ))}
          </HorizontalRail>
        </div>
      </section>

      {/* 6. TWO REALTIME LIVE ACTIVITY FEEDS */}
      {data.system.showLiveFeeds && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Feed 1: Live Deposits */}
          <div className="rounded-2xl glass-panel border border-white/10 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>LIVE</span>
                </span>
                <h3 className="font-display font-bold text-base text-white">
                  Lịch Sử Nạp Thẻ & Bank Tự Động
                </h3>
              </div>
              <span className="text-xs text-slate-400">Cập nhật thời gian thực</span>
            </div>

            <div className="max-h-[300px] overflow-y-auto divide-y divide-white/6">
              {(data.liveDeposits || []).map((item) => (
                <div
                  key={item.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs sm:text-sm">
                      <span className="font-semibold text-white">{item.usernameMasked}</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-300 truncate">{item.methodLabel}</span>
                    </div>
                    <div className="text-xs text-emerald-400 mt-0.5">
                      {item.status} · <span className="text-slate-500">{timeAgoVi(item.createdAt)}</span>
                    </div>
                  </div>
                  <span className="font-mono tabular-nums font-bold text-[#FFE7A8] shrink-0">
                    +{formatVnd(item.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Feed 2: Live Orders & Purchases */}
          <div className="rounded-2xl glass-panel border border-white/10 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>LIVE</span>
                </span>
                <h3 className="font-display font-bold text-base text-white">
                  Lịch Sử Mua Hàng & Dịch Vụ Tự Động
                </h3>
              </div>
              <span className="text-xs text-slate-400">Giao dịch mới nhất</span>
            </div>

            <div className="max-h-[300px] overflow-y-auto divide-y divide-white/6">
              {(data.liveOrders || []).map((item) => (
                <div
                  key={item.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors text-sm"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm text-slate-200 truncate">
                      <span className="font-semibold text-white mr-1.5">{item.usernameMasked}</span>
                      <span>{item.actionText}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{timeAgoVi(item.createdAt)}</div>
                  </div>
                  <span className="font-mono tabular-nums font-bold text-emerald-400 shrink-0">
                    {formatVnd(item.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

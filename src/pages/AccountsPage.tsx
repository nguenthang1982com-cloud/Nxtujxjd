import { useMemo, useState } from 'react';
import { Heart, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { AccountCard } from '../components/AccountCard';
import { HorizontalRail } from '../components/HorizontalRail';
import { useStore } from '../context/StoreContext';
import { calcDiscountPct, formatVnd } from '../lib/api';
import type { AccountSegment } from '../types';

export function AccountsPage() {
  const { data, wishlist, recentlyViewed } = useStore();

  const initialQuery = useMemo(() => {
    const hash = window.location.hash;
    const idx = hash.indexOf('?');
    if (idx === -1) return { q: '', sort: 'newest' };
    const p = new URLSearchParams(hash.slice(idx + 1));
    return { q: p.get('q') || '', sort: p.get('sort') || 'newest' };
  }, []);

  const [query, setQuery] = useState(initialQuery.q);
  const [game, setGame] = useState('all');
  const [segment, setSegment] = useState<'all' | AccountSegment>('all');
  const [maxPrice, setMaxPrice] = useState(6_000_000);
  const [rankFilter, setRankFilter] = useState('');
  const [sortBy, setSortBy] = useState(initialQuery.sort);
  const [onlyWishlist, setOnlyWishlist] = useState(false);

  const accounts = data?.accounts || [];

  const games = useMemo(
    () => Array.from(new Set(accounts.map((a) => a.game))),
    [accounts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rk = rankFilter.trim().toLowerCase();
    const list = accounts.filter((acc) => {
      if (onlyWishlist && !wishlist.includes(acc.id)) return false;
      if (game !== 'all' && acc.game !== game) return false;
      if (segment !== 'all' && acc.segment !== segment) return false;
      if (acc.price > maxPrice) return false;
      if (rk && !acc.rank.toLowerCase().includes(rk)) return false;
      if (
        q &&
        !acc.code.toLowerCase().includes(q) &&
        !acc.title.toLowerCase().includes(q) &&
        !acc.game.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'available' ? -1 : 1;
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'discount') {
        return calcDiscountPct(b.originalPrice, b.price) - calcDiscountPct(a.originalPrice, a.price);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [accounts, onlyWishlist, wishlist, game, segment, maxPrice, rankFilter, query, sortBy]);

  const recentAccounts = useMemo(
    () => recentlyViewed.map((id) => accounts.find((a) => a.id === id)).filter(Boolean) as typeof accounts,
    [recentlyViewed, accounts]
  );

  const resetFilters = () => {
    setQuery('');
    setGame('all');
    setSegment('all');
    setMaxPrice(6_000_000);
    setRankFilter('');
    setSortBy('newest');
    setOnlyWishlist(false);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-6 space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#E5B84B]">Giao dịch tự động · Không cần điền form</div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mt-1">Kho Tài Khoản Game VIP</h1>
        </div>
        <div className="text-sm text-slate-400">
          Hiển thị <span className="font-mono font-bold text-white">{filtered.length}</span> tài khoản phù hợp
        </div>
      </div>

      {/* Multi-layer Filter Bar */}
      <div className="rounded-2xl glass-panel border border-white/10 p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm mã #MS9024, tên skin, tướng..."
              className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-white/[0.05] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E5B84B]"
            />
          </div>

          <select
            value={game}
            onChange={(e) => setGame(e.target.value)}
            className="h-11 px-3.5 rounded-lg bg-[#111622] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E5B84B]"
          >
            <option value="all">Tất cả tựa game</option>
            {games.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={rankFilter}
            onChange={(e) => setRankFilter(e.target.value)}
            placeholder="Lọc theo Rank / Cấp độ..."
            className="h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E5B84B]"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-11 px-3.5 rounded-lg bg-[#111622] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E5B84B]"
          >
            <option value="newest">Sắp xếp: Mới nhất</option>
            <option value="price_asc">Giá: Thấp → Cao</option>
            <option value="price_desc">Giá: Cao → Thấp</option>
            <option value="discount">Giảm giá sâu nhất</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/8">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'vip', label: 'Acc VIP Chọn Lọc' },
              { id: 'sale', label: 'Acc Siêu Sale' },
              { id: 'clean', label: 'Trắng Thông Tin' },
              { id: 'random', label: 'Túi Mù / Random' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSegment(s.id as 'all' | AccountSegment)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  segment === s.id
                    ? 'bg-[#E5B84B] text-[#090B10]'
                    : 'bg-white/[0.04] text-slate-300 hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <SlidersHorizontal className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-400 whitespace-nowrap">
                Giá tối đa: <strong className="font-mono text-[#FFE7A8]">{formatVnd(maxPrice)}</strong>
              </span>
              <input
                type="range"
                min={200_000}
                max={6_000_000}
                step={100_000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-32 accent-[#E5B84B] cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyWishlist(!onlyWishlist)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                onlyWishlist
                  ? 'bg-rose-500/20 border-rose-400/45 text-rose-300'
                  : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${onlyWishlist ? 'fill-rose-400' : ''}`} />
              <span>Yêu thích ({wishlist.length})</span>
            </button>

            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại</span>
            </button>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl glass-panel border border-white/10 py-16 px-4 text-center space-y-3">
          <p className="text-base font-semibold text-white">Không tìm thấy tài khoản nào khớp bộ lọc</p>
          <p className="text-sm text-slate-400">Hãy thử mở rộng khoảng giá hoặc đặt lại bộ lọc để xem toàn bộ kho Acc.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 rounded-lg bg-[#E5B84B] text-[#090B10] font-semibold text-sm cursor-pointer"
          >
            Xem toàn bộ kho Acc
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((acc) => (
            <AccountCard key={acc.id} account={acc} showFlashProgress={acc.flashSale} />
          ))}
        </div>
      )}

      {/* Recently Viewed Rail */}
      {recentAccounts.length > 0 && (
        <section className="pt-6 border-t border-white/8 space-y-4">
          <h2 className="font-display font-bold text-xl text-white">Acc Vừa Xem Gần Đây</h2>
          <HorizontalRail>
            {recentAccounts.map((acc) => (
              <AccountCard key={acc.id} account={acc} compact />
            ))}
          </HorizontalRail>
        </section>
      )}
    </div>
  );
}

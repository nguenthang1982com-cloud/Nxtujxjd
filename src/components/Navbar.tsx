import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Bell,
  ChevronDown,
  Crown,
  Gift,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest, formatVnd, timeAgoVi } from '../lib/api';

const NAV_LINKS = [
  { label: 'Trang Chủ', path: '/' },
  { label: 'Mua Acc', path: '/accounts' },
  { label: 'Cày Thuê', path: '/boosting' },
  { label: 'Nạp Game & Key', path: '/topup-game' },
  { label: 'Nạp Tiền', path: '/topup' },
  { label: 'Vòng Quay', path: '/minigame' },
  { label: 'Săn Voucher', path: '/vouchers' },
  { label: 'Điểm Danh', path: '/checkin' },
];

export function Navbar() {
  const { data, route, navigate, logout, refresh } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const userRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const user = data?.user || null;
  const notifications = data?.notifications || [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !data) return { accounts: [], services: [] };
    const accounts = (data.accounts || [])
      .filter(
        (a) =>
          a.status === 'available' &&
          (a.code.toLowerCase().includes(q) ||
            a.title.toLowerCase().includes(q) ||
            a.game.toLowerCase().includes(q) ||
            a.rank.toLowerCase().includes(q))
      )
      .slice(0, 4);
    const services = (data.services || [])
      .filter((s) => s.title.toLowerCase().includes(q) || s.game.toLowerCase().includes(q) || s.zone.toLowerCase().includes(q))
      .slice(0, 3);
    return { accounts, services };
  }, [searchQuery, data]);

  const handleOpenNotif = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    setUserMenuOpen(false);
    if (next && unreadCount > 0) {
      try {
        await apiRequest('/api/notifications/read', { method: 'POST' });
        refresh();
      } catch {
        // Ignore
      }
    }
  };

  const hasMaintenanceBar = Boolean(user?.role === 'admin' && data?.maintenance.enabled);

  return (
    <header
      className={`fixed left-0 right-0 z-50 bg-[#090B10]/85 backdrop-blur-xl border-b border-white/8 transition-all ${
        hasMaintenanceBar ? 'top-10' : 'top-0'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
        >
          <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#F3CF6E] to-[#B88628] text-[#090B10] font-display font-extrabold text-lg flex items-center justify-center shadow-lg shadow-[#E5B84B]/15">
            {(data?.brand.logoText || 'K')[0]}
          </span>
          <span className="font-display font-extrabold text-lg tracking-tight text-white whitespace-nowrap group-hover:text-[#FFE7A8] transition-colors">
            {data?.brand.shopName || 'KRONOS SHOP'}
          </span>
        </button>

        {/* Smart Search Bar (Desktop) */}
        <div ref={searchRef} className="relative hidden md:block flex-1 max-w-[260px] xl:max-w-[300px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Tìm #MS9024, tên game, dịch vụ..."
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-white/[0.05] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E5B84B]/50 transition-colors"
          />
          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-11 rounded-xl glass-panel border border-white/12 shadow-2xl p-2 z-50">
              {searchResults.accounts.length === 0 && searchResults.services.length === 0 ? (
                <div className="py-4 px-3 text-center text-xs text-slate-400">
                  Không tìm thấy kết quả cho &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                <div className="space-y-1">
                  {searchResults.accounts.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        navigate(`/account/${acc.id}`);
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/8 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono text-[#E5B84B]">{acc.code} · {acc.game}</div>
                        <div className="text-xs text-white truncate">{acc.title}</div>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-white shrink-0">
                        {formatVnd(acc.price)}
                      </span>
                    </button>
                  ))}
                  {searchResults.services.map((srv) => (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        navigate(srv.kind === 'boosting' ? `/boosting?service=${srv.id}` : `/topup-game?service=${srv.id}`);
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/8 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs text-slate-400">{srv.zone} · {srv.game}</div>
                        <div className="text-xs text-white truncate">{srv.title}</div>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#E5B84B] shrink-0">
                        {formatVnd(srv.price)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Navigation Links (Desktop) */}
        <nav className="hidden xl:flex items-center gap-5 text-[13.5px] font-medium">
          {NAV_LINKS.map((item) => {
            const active = route === item.path || (item.path !== '/' && route.startsWith(item.path));
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#FFE7A8] border-[#E5B84B]'
                    : 'text-slate-300 border-transparent hover:text-white hover:border-white/25'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Auth / Account Zone */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!user ? (
            <>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-200 hover:text-white border border-white/12 hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Đăng Nhập
              </button>
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="btn-shimmer px-4 py-2 rounded-lg text-sm font-semibold text-[#090B10] bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                Đăng Ký
              </button>
            </>
          ) : (
            <>
              {/* Wallet Balance + TopUp */}
              <div className="hidden sm:flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-lg bg-white/[0.05] border border-white/10">
                <Wallet className="w-4 h-4 text-[#E5B84B]" />
                <span className="font-mono tabular-nums text-sm font-semibold text-white">
                  {formatVnd(user.balance)}
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/topup')}
                  className="ml-1 px-2.5 py-1 rounded-md bg-[#E5B84B] text-[#090B10] text-xs font-bold hover:brightness-110 transition-all whitespace-nowrap cursor-pointer flex items-center gap-0.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nạp</span>
                </button>
              </div>

              {/* Personal Notification Bell */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={handleOpenNotif}
                  aria-label="Thông báo cá nhân"
                  className="relative w-10 h-10 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-slate-200 hover:text-[#FFE7A8] hover:border-[#E5B84B]/40 transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white font-mono text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 top-12 w-[330px] max-w-[calc(100vw-2rem)] rounded-xl glass-panel border border-white/12 shadow-2xl overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-white/8 flex items-center justify-between">
                      <span className="font-display font-semibold text-sm text-white">Thông Báo Cá Nhân</span>
                      <span className="text-xs text-slate-400">{notifications.length} tin</span>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-white/6">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-400">Chưa có thông báo mới.</div>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <div key={n.id} className={`p-3.5 ${n.read ? 'opacity-75' : 'bg-[#E5B84B]/[0.05]'}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-white">{n.title}</span>
                              <span className="text-[11px] text-slate-400 shrink-0">{timeAgoVi(n.createdAt)}</span>
                            </div>
                            <p className="text-xs text-slate-300 mt-1 leading-relaxed">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile Dropdown */}
              <div ref={userRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(!userMenuOpen);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 hover:border-[#E5B84B]/40 transition-colors cursor-pointer"
                >
                  <span className="w-8 h-8 rounded-md bg-gradient-to-br from-[#E5B84B]/30 to-[#E5B84B]/10 border border-[#E5B84B]/40 text-[#FFE7A8] font-display font-bold text-xs flex items-center justify-center">
                    {user.avatar}
                  </span>
                  <div className="hidden sm:block text-left leading-tight">
                    <div className="text-xs font-semibold text-white max-w-[100px] truncate">{user.username}</div>
                    <div className="text-[11px] text-[#E5B84B] flex items-center gap-1">
                      <Crown className="w-3 h-3" />
                      <span>VIP {user.vipLevel}</span>
                    </div>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 top-12 w-60 rounded-xl glass-panel border border-white/12 shadow-2xl p-1.5 z-50">
                    <div className="px-3 py-2.5 border-b border-white/8 mb-1 sm:hidden">
                      <div className="text-xs text-slate-400">Số dư ví</div>
                      <div className="font-mono tabular-nums text-sm font-bold text-[#E5B84B]">
                        {formatVnd(user.balance)}
                      </div>
                    </div>

                    {/* ONLY rendered when logged-in user is strictly an admin */}
                    {user.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          navigate('/admin/dashboard');
                        }}
                        className="w-full px-3 py-2 rounded-lg text-left text-sm font-semibold text-[#FFE7A8] bg-[#E5B84B]/12 hover:bg-[#E5B84B]/20 flex items-center gap-2.5 mb-1 cursor-pointer"
                      >
                        <LayoutDashboard className="w-4 h-4" />
                        <span>Trang Quản Trị</span>
                      </button>
                    )}

                    {[
                      { label: 'Hồ sơ & Hạng VIP', path: '/profile', icon: User },
                      { label: 'Acc đã mua', path: '/profile?tab=purchased', icon: KeyRound },
                      { label: 'Đơn dịch vụ', path: '/profile?tab=orders', icon: ShoppingBag },
                      { label: 'Phiếu bảo hành', path: '/support', icon: ShieldCheck },
                      { label: 'Tiếp thị liên kết', path: '/affiliate', icon: Share2 },
                      { label: 'Biến động số dư', path: '/profile?tab=ledger', icon: History },
                      { label: 'Kho Voucher', path: '/profile?tab=vouchers', icon: Gift },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => {
                            setUserMenuOpen(false);
                            navigate(item.path);
                          }}
                          className="w-full px-3 py-2 rounded-lg text-left text-sm text-slate-200 hover:bg-white/8 hover:text-white flex items-center gap-2.5 cursor-pointer"
                        >
                          <Icon className="w-4 h-4 text-slate-400" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}

                    <div className="border-t border-white/8 mt-1 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          logout();
                        }}
                        className="w-full px-3 py-2 rounded-lg text-left text-sm text-rose-400 hover:bg-rose-500/10 flex items-center gap-2.5 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Mở menu điều hướng"
            className="xl:hidden w-10 h-10 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden bg-[#0D1017] border-b border-white/10 px-4 py-4 space-y-3">
          <div className="relative md:hidden">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  setMobileOpen(false);
                  navigate(`/accounts?q=${encodeURIComponent(searchQuery.trim())}`);
                }
              }}
              placeholder="Tìm mã #MS, tựa game..."
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-white/[0.05] border border-white/10 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate(item.path);
                }}
                className={`px-3 py-2.5 rounded-lg text-sm font-medium text-left cursor-pointer ${
                  route === item.path
                    ? 'bg-[#E5B84B]/15 text-[#FFE7A8] border border-[#E5B84B]/30'
                    : 'bg-white/[0.03] text-slate-200 border border-white/6'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

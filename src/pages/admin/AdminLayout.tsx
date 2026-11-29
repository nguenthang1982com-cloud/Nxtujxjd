import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Crown,
  ExternalLink,
  Gamepad2,
  Gift,
  LayoutDashboard,
  Layers,
  LogOut,
  Megaphone,
  Menu,
  Palette,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';
import type { AdminStatePayload } from '../../types';
import {
  AdminAccountsPage,
  AdminDashboardPage,
  AdminDepositsPage,
  AdminOrdersPage,
  AdminServicesKeysPage,
} from './AdminCorePages';
import {
  AdminBanksPage,
  AdminMarketingPage,
  AdminTicketsPage,
  AdminTopReviewsPage,
  AdminUsersVipPage,
} from './AdminBusinessPages';
import {
  AdminAuditLogPage,
  AdminBrandingPage,
  AdminGamificationPage,
  AdminSystemMaintenancePage,
} from './AdminSystemPages';

export interface AdminNavItem {
  id: string;
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: 'pendingOrders' | 'pendingDeposits' | 'pendingTickets';
}

const ADMIN_NAV: AdminNavItem[] = [
  { id: 'dashboard', label: '1. Tổng Quan (Dashboard)', path: '/admin/dashboard', icon: LayoutDashboard },
  { id: 'accounts', label: '2. Kho Acc Game', path: '/admin/accounts', icon: Gamepad2 },
  { id: 'services', label: '3. Dịch Vụ & Kho Key', path: '/admin/services', icon: Layers },
  { id: 'orders', label: '4. Đơn Cày Thuê & Nạp', path: '/admin/orders', icon: ShoppingBag, badgeKey: 'pendingOrders' },
  { id: 'deposits', label: '5. Nạp Thẻ & Bank', path: '/admin/deposits', icon: CreditCard, badgeKey: 'pendingDeposits' },
  { id: 'banks', label: '6. Cài Đặt Bank & VietQR', path: '/admin/banks', icon: Building2 },
  { id: 'users', label: '7. Thành Viên, VIP & CTV', path: '/admin/users', icon: Users },
  { id: 'tickets', label: '8. Bảo Hành & Tickets', path: '/admin/tickets', icon: ShieldAlert, badgeKey: 'pendingTickets' },
  { id: 'marketing', label: '9. Banner, Flash & Popup', path: '/admin/marketing', icon: Megaphone },
  { id: 'top-reviews', label: '10. Top Nạp & Đánh Giá', path: '/admin/top-reviews', icon: Crown },
  { id: 'gamification', label: '11. Voucher, Quay & Điểm Danh', path: '/admin/gamification', icon: Gift },
  { id: 'branding', label: '12. Liên Hệ & Thương Hiệu', path: '/admin/branding', icon: Palette },
  { id: 'audit', label: '13. Nhật Ký Hệ Thống', path: '/admin/audit', icon: Activity },
  { id: 'system', label: '14. Hệ Thống & Bảo Trì', path: '/admin/system', icon: Settings },
];

export function AdminLayout() {
  const { data, route, navigate, logout, refresh } = useStore();
  const [adminState, setAdminState] = useState<AdminStatePayload | null>(null);
  const [loadingAdmin, setLoadingAdmin] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const loadAdmin = useCallback(async () => {
    try {
      const state = await apiRequest<AdminStatePayload>('/api/admin/state');
      setAdminState(state);
    } catch {
      // Non-admin or expired
    } finally {
      setLoadingAdmin(false);
    }
  }, []);

  useEffect(() => {
    if (data?.user?.role === 'admin') {
      loadAdmin();
    }
  }, [data?.user?.role, data?.version, loadAdmin]);

  const reloadAll = useCallback(async () => {
    await Promise.all([loadAdmin(), refresh()]);
  }, [loadAdmin, refresh]);

  if (!data || data.user?.role !== 'admin') return null;

  const activeNav = ADMIN_NAV.find((n) => route === n.path) || ADMIN_NAV[0];
  const hasMaintenanceBar = Boolean(data.maintenance.enabled);

  const renderPage = () => {
    if (loadingAdmin || !adminState) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-32 rounded-2xl bg-white/[0.04] animate-pulse border border-white/8" />
          ))}
        </div>
      );
    }
    switch (activeNav.id) {
      case 'dashboard':
        return <AdminDashboardPage state={adminState} onNavigate={navigate} />;
      case 'accounts':
        return <AdminAccountsPage state={adminState} onReload={reloadAll} />;
      case 'services':
        return <AdminServicesKeysPage state={adminState} onReload={reloadAll} />;
      case 'orders':
        return <AdminOrdersPage state={adminState} onReload={reloadAll} />;
      case 'deposits':
        return <AdminDepositsPage state={adminState} onReload={reloadAll} />;
      case 'banks':
        return <AdminBanksPage state={adminState} onReload={reloadAll} />;
      case 'users':
        return <AdminUsersVipPage state={adminState} onReload={reloadAll} />;
      case 'tickets':
        return <AdminTicketsPage state={adminState} onReload={reloadAll} />;
      case 'marketing':
        return <AdminMarketingPage state={adminState} onReload={reloadAll} />;
      case 'top-reviews':
        return <AdminTopReviewsPage state={adminState} onReload={reloadAll} />;
      case 'gamification':
        return <AdminGamificationPage state={adminState} onReload={reloadAll} />;
      case 'branding':
        return <AdminBrandingPage state={adminState} onReload={reloadAll} />;
      case 'audit':
        return <AdminAuditLogPage state={adminState} />;
      case 'system':
        return <AdminSystemMaintenancePage state={adminState} onReload={reloadAll} />;
      default:
        return <AdminDashboardPage state={adminState} onNavigate={navigate} />;
    }
  };

  return (
    <div className={`min-h-screen bg-[#080A0F] text-[#F4F6FA] flex ${hasMaintenanceBar ? 'pt-10' : ''}`}>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col fixed left-0 bottom-0 z-40 bg-[#0D1018] border-r border-white/10 transition-all duration-200 ${
          hasMaintenanceBar ? 'top-10' : 'top-0'
        } ${collapsed ? 'w-[80px]' : 'w-[280px]'}`}
      >
        <div className="h-16 px-4 border-b border-white/8 flex items-center justify-between gap-2 shrink-0">
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-display font-extrabold text-base text-[#FFE7A8] truncate">
                {data.brand.shopName}
              </div>
              <div className="text-xs text-slate-400 truncate">Quản Trị Doanh Nghiệp</div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Thu gọn menu"
            className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer shrink-0 mx-auto"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeNav.id === item.id;
            const badgeCount = item.badgeKey && adminState ? adminState.kpis[item.badgeKey] : 0;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                onClick={() => navigate(item.path)}
                className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left text-[14px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E5B84B] text-[#090B10] font-bold'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-5 h-5 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && badgeCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-md font-mono text-xs font-bold shrink-0 ${
                      active ? 'bg-[#090B10]/20 text-[#090B10]' : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/8 space-y-1.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full px-3 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/10 text-sm font-medium text-white flex items-center gap-3 cursor-pointer"
          >
            <ExternalLink className="w-4 h-4 text-[#E5B84B] shrink-0" />
            {!collapsed && <span className="truncate">Xem Trang Shop</span>}
          </button>
          <button
            type="button"
            onClick={logout}
            className="w-full px-3 py-2.5 rounded-xl hover:bg-rose-500/15 text-sm font-medium text-rose-400 flex items-center gap-3 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Đăng Xuất</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/75 backdrop-blur-sm flex">
          <div className="w-[290px] bg-[#0D1018] h-full border-r border-white/10 flex flex-col">
            <div className="h-16 px-4 border-b border-white/8 flex items-center justify-between">
              <span className="font-display font-bold text-base text-[#FFE7A8]">Admin Panel</span>
              <button type="button" onClick={() => setMobileMenu(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeNav.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMobileMenu(false);
                      navigate(item.path);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium ${
                      active ? 'bg-[#E5B84B] text-[#090B10] font-bold' : 'text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenu(false)} />
        </div>
      )}

      {/* Main Spacious Workspace */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-[80px]' : 'lg:pl-[280px]'
        }`}
      >
        <header className="sticky top-0 z-30 h-16 bg-[#080A0F]/90 backdrop-blur-xl border-b border-white/8 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              className="lg:hidden w-10 h-10 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-white"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-xs text-slate-400">Quản Trị Hệ Thống</div>
              <h1 className="font-display font-bold text-lg sm:text-xl text-white truncate">{activeNav.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 rounded-lg bg-white/[0.06] border border-white/12 text-sm font-medium text-white hover:border-[#E5B84B]/50 flex items-center gap-2 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 text-[#E5B84B]" />
              <span className="hidden sm:inline">Kiểm Thử Shop</span>
            </button>
            <div className="px-3.5 py-2 rounded-lg bg-[#E5B84B]/12 border border-[#E5B84B]/30 text-sm font-semibold text-[#FFE7A8]">
              {data.user.username}
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8 max-w-[1600px] w-full mx-auto">{renderPage()}</main>
      </div>
    </div>
  );
}

import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Lock,
  Plus,
  Power,
  Trash2,
  Upload,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest, timeAgoVi } from '../../lib/api';
import type { AdminStatePayload, VoucherRecord } from '../../types';

/* ================= 11. GAMIFICATION: VOUCHERS, WHEEL, CHECK-IN ================= */
export function AdminGamificationPage({
  state,
  onReload,
}: {
  state: AdminStatePayload;
  onReload: () => Promise<void>;
}) {
  const { notify } = useStore();
  const [vouchers, setVouchers] = useState<VoucherRecord[]>(state.vouchers);
  const [prizes, setPrizes] = useState(state.wheelPrizes);
  const [checkIns, setCheckIns] = useState(state.checkInRewards);
  const [spinCost, setSpinCost] = useState(state.system.wheelSpinCost);
  const [busy, setBusy] = useState(false);

  const addVoucher = () => {
    setVouchers([
      {
        id: `vch_${Date.now()}`,
        code: `SALE${Math.floor(10 + Math.random() * 89)}`,
        title: 'Mã Giảm Giá Mới',
        description: 'Áp dụng toàn bộ sản phẩm',
        discountType: 'percent',
        value: 10,
        minOrder: 100_000,
        maxUses: 100,
        usedCount: 0,
        expiresAt: new Date(Date.now() + 7 * 86400_000).toISOString(),
        active: true,
      },
      ...vouchers,
    ]);
  };

  const saveAll = async () => {
    setBusy(true);
    try {
      await apiRequest('/api/admin/gamification', {
        method: 'PUT',
        body: { vouchers, wheelPrizes: prizes, checkInRewards: checkIns, wheelSpinCost: spinCost },
      });
      await onReload();
      notify('success', 'Đã lưu toàn bộ Voucher, Vòng Quay & Quà Điểm Danh 7 Ngày!');
    } catch (err) {
      notify('error', 'Lỗi lưu cấu hình', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-white">Quản Lý Voucher, Vòng Quay & Điểm Danh 7 Ngày</h2>
          <p className="text-sm text-slate-400 mt-1">Chỉnh sửa mã giảm giá, tỷ lệ trúng thưởng Vòng Quay và mốc quà điểm danh.</p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={saveAll}
          className="px-7 py-3 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
        >
          {busy ? 'Đang lưu...' : 'Lưu Toàn Bộ'}
        </button>
      </div>

      {/* Vouchers */}
      <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-white">Danh Sách Mã Giảm Giá ({vouchers.length})</h3>
          <button
            type="button"
            onClick={addVoucher}
            className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/15 text-sm font-semibold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Tạo Mã Mới
          </button>
        </div>

        <div className="space-y-3">
          {vouchers.map((v, i) => (
            <div key={v.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-xl bg-white/[0.03] border border-white/8 items-center">
              <input
                type="text"
                value={v.code}
                onChange={(e) => {
                  const next = [...vouchers];
                  next[i] = { ...v, code: e.target.value.toUpperCase() };
                  setVouchers(next);
                }}
                className="md:col-span-2 h-10 px-3 rounded-lg bg-black/40 border border-white/15 font-mono text-sm font-bold text-[#FFE7A8]"
              />
              <input
                type="text"
                value={v.title}
                onChange={(e) => {
                  const next = [...vouchers];
                  next[i] = { ...v, title: e.target.value };
                  setVouchers(next);
                }}
                className="md:col-span-3 h-10 px-3 rounded-lg bg-black/40 border border-white/15 text-sm text-white"
              />
              <select
                value={v.discountType}
                onChange={(e) => {
                  const next = [...vouchers];
                  next[i] = { ...v, discountType: e.target.value as 'percent' | 'fixed' };
                  setVouchers(next);
                }}
                className="md:col-span-2 h-10 px-2.5 rounded-lg bg-[#0B0F19] border border-white/15 text-xs text-white"
              >
                <option value="percent">Giảm %</option>
                <option value="fixed">Giảm VNĐ</option>
              </select>
              <input
                type="number"
                value={v.value}
                onChange={(e) => {
                  const next = [...vouchers];
                  next[i] = { ...v, value: Number(e.target.value) };
                  setVouchers(next);
                }}
                className="md:col-span-2 h-10 px-3 rounded-lg bg-black/40 border border-white/15 font-mono text-sm text-white"
              />
              <input
                type="number"
                value={v.maxUses}
                onChange={(e) => {
                  const next = [...vouchers];
                  next[i] = { ...v, maxUses: Number(e.target.value) };
                  setVouchers(next);
                }}
                className="md:col-span-2 h-10 px-3 rounded-lg bg-black/40 border border-white/15 font-mono text-sm text-slate-300"
              />
              <button
                type="button"
                onClick={() => setVouchers(vouchers.filter((x) => x.id !== v.id))}
                className="md:col-span-1 h-10 rounded-lg bg-rose-500/15 text-rose-300 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Wheel Prizes */}
      <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-display font-bold text-lg text-white">Tỷ Lệ & Phần Quà Vòng Quay May Mắn</h3>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-300">Giá 1 lượt quay (VNĐ):</span>
            <input
              type="number"
              value={spinCost}
              onChange={(e) => setSpinCost(Number(e.target.value))}
              className="w-32 h-10 px-3 rounded-lg bg-black/40 border border-white/15 font-mono text-sm font-bold text-[#FFE7A8]"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {prizes.map((p, i) => (
            <div key={p.id} className="grid grid-cols-12 gap-2 p-3 rounded-xl bg-white/[0.03] border border-white/8 items-center">
              <input
                type="text"
                value={p.label}
                onChange={(e) => {
                  const next = [...prizes];
                  next[i] = { ...p, label: e.target.value };
                  setPrizes(next);
                }}
                className="col-span-5 h-9 px-2.5 rounded-lg bg-black/40 border border-white/15 text-sm text-white"
              />
              <input
                type="number"
                value={p.value}
                onChange={(e) => {
                  const next = [...prizes];
                  next[i] = { ...p, value: Number(e.target.value) };
                  setPrizes(next);
                }}
                title="Giá trị thưởng"
                className="col-span-4 h-9 px-2.5 rounded-lg bg-black/40 border border-white/15 font-mono text-xs text-[#FFE7A8]"
              />
              <input
                type="number"
                value={p.weight}
                onChange={(e) => {
                  const next = [...prizes];
                  next[i] = { ...p, weight: Number(e.target.value) };
                  setPrizes(next);
                }}
                title="Trọng số tỷ lệ"
                className="col-span-3 h-9 px-2.5 rounded-lg bg-black/40 border border-white/15 font-mono text-xs text-emerald-400"
              />
            </div>
          ))}
        </div>
      </div>

      {/* 7-Day Check-In */}
      <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-4">
        <h3 className="font-display font-bold text-lg text-white">Cấu Hình Quà Điểm Danh 7 Ngày</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {checkIns.map((c, i) => (
            <div key={c.day} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/8 space-y-2">
              <div className="text-xs font-bold text-[#FFE7A8]">Ngày {c.day}</div>
              <input
                type="text"
                value={c.label}
                onChange={(e) => {
                  const next = [...checkIns];
                  next[i] = { ...c, label: e.target.value };
                  setCheckIns(next);
                }}
                className="w-full h-9 px-2.5 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
              />
              <input
                type="number"
                value={c.amount}
                onChange={(e) => {
                  const next = [...checkIns];
                  next[i] = { ...c, amount: Number(e.target.value) };
                  setCheckIns(next);
                }}
                className="w-full h-9 px-2.5 rounded-lg bg-black/40 border border-white/15 font-mono text-xs text-emerald-400"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================= 12. BRANDING & CONTACT LINKS MANAGER ================= */
export function AdminBrandingPage({
  state,
  onReload,
}: {
  state: AdminStatePayload;
  onReload: () => Promise<void>;
}) {
  const { notify } = useStore();
  const [brand, setBrand] = useState(state.brand);
  const [contact, setContact] = useState(state.contact);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest('/api/admin/branding', { method: 'PUT', body: { brand, contact } });
      await onReload();
      notify('success', 'Đã cập nhật thương hiệu, Footer & Nút Liên Hệ góc phải!');
    } catch (err) {
      notify('error', 'Lỗi cập nhật', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-white">Quản Lý Thương Hiệu & Kênh Liên Hệ Nổi</h2>
          <p className="text-sm text-slate-400 mt-1">Thay đổi Tên Shop, Logo, Footer và toàn bộ đường dẫn trên Nút Liên Hệ logo tròn góc dưới bên phải.</p>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="px-7 py-3 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
        >
          {busy ? 'Đang lưu...' : 'Lưu Thay Đổi'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-4">
          <h3 className="font-display font-bold text-lg text-white">Thông Tin Thương Hiệu & Footer</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-slate-300 mb-1">Tên Shop</label>
              <input
                type="text"
                value={brand.shopName}
                onChange={(e) => setBrand({ ...brand, shopName: e.target.value })}
                className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Ký hiệu Logo</label>
              <input
                type="text"
                value={brand.logoText}
                onChange={(e) => setBrand({ ...brand, logoText: e.target.value })}
                className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1">Slogan</label>
            <input
              type="text"
              value={brand.slogan}
              onChange={(e) => setBrand({ ...brand, slogan: e.target.value })}
              className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1">Mô tả chân trang (Footer)</label>
            <textarea
              rows={3}
              value={brand.footerDescription}
              onChange={(e) => setBrand({ ...brand, footerDescription: e.target.value })}
              className="w-full p-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1">Cam kết bảo hành</label>
            <input
              type="text"
              value={brand.warrantyCommitment}
              onChange={(e) => setBrand({ ...brand, warrantyCommitment: e.target.value })}
              className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-4">
          <h3 className="font-display font-bold text-lg text-white">Kênh Liên Hệ Nút Logo Tròn (Góc Phải)</h3>
          {[
            { label: 'Facebook Messenger URL', key: 'messenger' as const },
            { label: 'Zalo CSKH URL', key: 'zalo' as const },
            { label: 'Discord Community URL', key: 'discord' as const },
            { label: 'Telegram Support URL', key: 'telegram' as const },
            { label: 'Số Hotline CSKH', key: 'hotline' as const },
            { label: 'Giờ làm việc hỗ trợ', key: 'workingHours' as const },
          ].map((f) => (
            <div key={f.key}>
              <label className="block text-sm text-slate-300 mb-1">{f.label}</label>
              <input
                type="text"
                value={contact[f.key]}
                onChange={(e) => setContact({ ...contact, [f.key]: e.target.value })}
                className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}

/* ================= 13. AUDIT LOG PAGE ================= */
export function AdminAuditLogPage({ state }: { state: AdminStatePayload }) {
  const [filter, setFilter] = useState('');
  const logs = state.auditLogs.filter(
    (l) =>
      l.action.toLowerCase().includes(filter.toLowerCase()) ||
      l.detail.toLowerCase().includes(filter.toLowerCase()) ||
      l.actor.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-white">Nhật Ký Hoạt Động Hệ Thống (Audit Log)</h2>
          <p className="text-sm text-slate-400 mt-1">Ghi nhận tự động mọi thao tác quản trị quan trọng giúp vận hành minh bạch.</p>
        </div>
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Lọc theo hành động hoặc nội dung..."
          className="h-11 px-4 rounded-xl bg-[#111622] border border-white/15 text-sm text-white w-72"
        />
      </div>

      <div className="rounded-2xl bg-[#111622] border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 uppercase bg-white/[0.03] border-b border-white/10">
              <tr>
                <th className="py-4 px-5">Thời Gian</th>
                <th className="py-4 px-4">Người Thực Hiện</th>
                <th className="py-4 px-4">Mã Hành Động</th>
                <th className="py-4 px-5">Chi Tiết Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5 font-mono text-xs text-slate-400 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString('vi-VN')} ({timeAgoVi(log.createdAt)})
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-white">{log.actor}</td>
                  <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#FFE7A8]">{log.action}</td>
                  <td className="py-3.5 px-5 text-slate-200">{log.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ================= 14. SYSTEM SETTINGS, MAINTENANCE & BACKUP ================= */
export function AdminSystemMaintenancePage({
  state,
  onReload,
}: {
  state: AdminStatePayload;
  onReload: () => Promise<void>;
}) {
  const { notify } = useStore();
  const [maintenance, setMaintenance] = useState(state.maintenance);
  const [system, setSystem] = useState(state.system);
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const saveSettings = async (overrideMaintenance?: typeof maintenance) => {
    setBusy(true);
    try {
      const m = overrideMaintenance || maintenance;
      await apiRequest('/api/admin/system', {
        method: 'PUT',
        body: {
          maintenance: m,
          system,
          newAdminPassword: newAdminPassword.trim() || undefined,
        },
      });
      setNewAdminPassword('');
      await onReload();
      notify(
        'success',
        overrideMaintenance
          ? m.enabled
            ? 'Đã BẬT Chế Độ Bảo Trì Website!'
            : 'Đã TẮT Chế Độ Bảo Trì Website!'
          : 'Đã lưu cài đặt hệ thống & bảo mật!'
      );
    } catch (err) {
      notify('error', 'Lỗi lưu hệ thống', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async () => {
    try {
      const data = await apiRequest<unknown>('/api/admin/backup/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kronos-shop-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('success', 'Đã xuất tệp sao lưu JSON thành công!');
    } catch (err) {
      notify('error', 'Không thể xuất sao lưu', (err as Error).message);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await apiRequest('/api/admin/backup/import', { method: 'POST', body: parsed });
      await onReload();
      notify('success', 'Khôi phục dữ liệu từ JSON thành công!');
    } catch (err) {
      notify('error', 'Tệp JSON không hợp lệ', (err as Error).message);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-8">
      {/* Instant Maintenance Mode Master Switch */}
      <div
        className={`rounded-2xl p-6 sm:p-7 border space-y-5 ${
          maintenance.enabled
            ? 'bg-amber-500/10 border-amber-500/45'
            : 'bg-[#111622] border-white/10'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-300 shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display font-bold text-2xl text-white">Chế Độ Bảo Trì Website (Chỉ Khóa Người Dùng)</h2>
              <p className="text-sm text-slate-300 mt-1">
                Khi bật, toàn bộ khách vãng lai & người dùng thường sẽ thấy Màn Hình Bảo Trì đếm ngược. Tài khoản Admin vẫn truy cập và kiểm thử mọi trang bình thường 100%.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              const next = { ...maintenance, enabled: !maintenance.enabled };
              setMaintenance(next);
              saveSettings(next);
            }}
            className={`px-6 py-3.5 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer shrink-0 ${
              maintenance.enabled
                ? 'bg-emerald-500 text-[#090B10]'
                : 'bg-amber-500 text-[#090B10]'
            }`}
          >
            <Power className="w-5 h-5" />
            <span>{maintenance.enabled ? 'TẮT BẢO TRÌ NGAY' : 'BẬT BẢO TRÌ WEBSITE'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-sm text-slate-300 mb-1">Tiêu đề màn hình bảo trì</label>
            <input
              type="text"
              value={maintenance.title}
              onChange={(e) => setMaintenance({ ...maintenance, title: e.target.value })}
              className="w-full h-11 px-3.5 rounded-lg bg-black/40 border border-white/15 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-slate-300 mb-1">Mốc thời gian mở lại</label>
              <input
                type="datetime-local"
                value={maintenance.estimatedEnd.slice(0, 16)}
                onChange={(e) =>
                  setMaintenance({ ...maintenance, estimatedEnd: new Date(e.target.value).toISOString() })
                }
                className="w-full h-11 px-3 rounded-lg bg-black/40 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Tiến độ hiển thị (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={maintenance.progressPercent}
                onChange={(e) => setMaintenance({ ...maintenance, progressPercent: Number(e.target.value) })}
                className="w-full h-11 px-3 rounded-lg bg-black/40 border border-white/15 font-mono text-sm text-[#FFE7A8]"
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm text-slate-300 mb-1">Lý do bảo trì hiển thị cho khách</label>
            <textarea
              rows={2}
              value={maintenance.reason}
              onChange={(e) => setMaintenance({ ...maintenance, reason: e.target.value })}
              className="w-full p-3.5 rounded-lg bg-black/40 border border-white/15 text-sm text-white"
            />
          </div>
        </div>
      </div>

      {/* Live Feeds, Admin Password & JSON Backup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-5">
          <h3 className="font-display font-bold text-xl text-white">Cấu Hình Realtime & Bảo Mật Admin</h3>

          <div className="space-y-3">
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.03] border border-white/8 cursor-pointer">
              <span className="text-sm text-white">Hiển thị 2 bảng Lịch Sử Nạp & Mua Tự Động cuối Trang Chủ</span>
              <input
                type="checkbox"
                checked={system.showLiveFeeds}
                onChange={(e) => setSystem({ ...system, showLiveFeeds: e.target.checked })}
                className="w-5 h-5 accent-[#E5B84B]"
              />
            </label>
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.03] border border-white/8 cursor-pointer">
              <span className="text-sm text-white">Hiển thị Live Toast giao dịch nổi góc dưới bên trái</span>
              <input
                type="checkbox"
                checked={system.showLiveToast}
                onChange={(e) => setSystem({ ...system, showLiveToast: e.target.checked })}
                className="w-5 h-5 accent-[#E5B84B]"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-white/8 space-y-2">
            <label className="text-sm font-semibold text-[#FFE7A8] flex items-center gap-1.5">
              <Lock className="w-4 h-4" /> Đổi Mật Khẩu Tài Khoản Admin (Để trống nếu không đổi)
            </label>
            <input
              type="password"
              value={newAdminPassword}
              onChange={(e) => setNewAdminPassword(e.target.value)}
              placeholder="Nhập mật khẩu Admin mới (tối thiểu 6 ký tự)..."
              className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
            />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => saveSettings()}
            className="w-full h-12 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
          >
            {busy ? 'Đang lưu...' : 'Lưu Toàn Bộ Cài Đặt Hệ Thống'}
          </button>
        </div>

        {/* 1-Click JSON Export / Import */}
        <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <h3 className="font-display font-bold text-xl text-white">Sao Lưu & Khôi Phục Dữ Liệu (JSON)</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Xuất toàn bộ dữ liệu cửa hàng (Thành viên, Kho Acc, Đơn dịch vụ, Bank VietQR, Banner, Voucher, Audit Log) thành 1 tệp JSON an toàn hoặc khôi phục lại chỉ với 1 chạm.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={handleExport}
              className="py-4 px-5 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/15 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-5 h-5 text-[#E5B84B]" />
              <span>Xuất Sao Lưu (Export)</span>
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="py-4 px-5 rounded-xl bg-[#E5B84B]/15 hover:bg-[#E5B84B]/25 border border-[#E5B84B]/40 text-[#FFE7A8] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-5 h-5" />
              <span>Khôi Phục (Import JSON)</span>
            </button>
            <input ref={fileRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
          </div>
        </div>
      </div>
    </div>
  );
}

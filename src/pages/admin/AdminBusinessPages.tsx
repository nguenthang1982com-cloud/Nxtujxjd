import React, { useState } from 'react';
import {
  Building2,
  Eye,
  EyeOff,
  Lock,
  Plus,
  RotateCcw,
  Send,
  Star,
  Trash2,
  Unlock,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest, formatVnd, timeAgoVi } from '../../lib/api';
import type {
  AdminStatePayload,
  BankAccountConfig,
  BannerSlide,
  TicketStatus,
  UserPublic,
  UserRole,
} from '../../types';

/* ================= 6. BANKS & VIETQR MANAGER ================= */
export function AdminBanksPage({
  state,
  onReload,
}: {
  state: AdminStatePayload;
  onReload: () => Promise<void>;
}) {
  const { notify } = useStore();
  const [form, setForm] = useState<Partial<BankAccountConfig>>({
    bankName: '',
    bankCode: 'MB',
    accountNumber: '',
    accountHolder: '',
    branch: '',
    transferPrefix: 'NAPSHOP',
    active: true,
  });
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (form.id) {
        await apiRequest(`/api/admin/banks/${form.id}`, { method: 'PUT', body: form });
        notify('success', 'Đã cập nhật tài khoản ngân hàng & VietQR!');
      } else {
        await apiRequest('/api/admin/banks', { method: 'POST', body: form });
        notify('success', 'Đã thêm ngân hàng mới — đồng bộ tức thì ra trang Nạp Tiền!');
      }
      setForm({
        bankName: '',
        bankCode: 'MB',
        accountNumber: '',
        accountHolder: '',
        branch: '',
        transferPrefix: 'NAPSHOP',
        active: true,
      });
      await onReload();
    } catch (err) {
      notify('error', 'Lỗi lưu ngân hàng', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/admin/banks/${id}`, { method: 'DELETE' });
      await onReload();
      notify('success', 'Đã xóa tài khoản ngân hàng');
    } catch (err) {
      notify('error', 'Lỗi xóa ngân hàng', (err as Error).message);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
      <form
        onSubmit={handleSave}
        className="xl:col-span-5 rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-4"
      >
        <h2 className="font-display font-bold text-xl text-white">
          {form.id ? 'Chỉnh Sửa Ngân Hàng VietQR' : 'Thêm Tài Khoản Bank / Ví Điện Tử'}
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm text-slate-300 mb-1">Tên Ngân Hàng / Ví *</label>
            <input
              type="text"
              required
              value={form.bankName || ''}
              onChange={(e) => setForm({ ...form, bankName: e.target.value })}
              placeholder="VD: MB Bank"
              className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1">Mã VietQR (MB, VCB, TCB, ACB) *</label>
            <input
              type="text"
              required
              value={form.bankCode || ''}
              onChange={(e) => setForm({ ...form, bankCode: e.target.value.toUpperCase() })}
              className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 font-mono text-sm text-[#FFE7A8]"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm text-slate-300 mb-1">Số Tài Khoản *</label>
          <input
            type="text"
            required
            value={form.accountNumber || ''}
            onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
            className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 font-mono text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-sm text-slate-300 mb-1">Chủ Tài Khoản *</label>
          <input
            type="text"
            required
            value={form.accountHolder || ''}
            onChange={(e) => setForm({ ...form, accountHolder: e.target.value.toUpperCase() })}
            className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm text-slate-300 mb-1">Chi Nhánh</label>
            <input
              type="text"
              value={form.branch || ''}
              onChange={(e) => setForm({ ...form, branch: e.target.value })}
              className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1">Tiền tố nội dung CK</label>
            <input
              type="text"
              required
              value={form.transferPrefix || 'NAPSHOP'}
              onChange={(e) => setForm({ ...form, transferPrefix: e.target.value.toUpperCase() })}
              className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 font-mono text-sm text-[#FFE7A8]"
            />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
          <input
            type="checkbox"
            checked={form.active !== false}
            onChange={(e) => setForm({ ...form, active: e.target.checked })}
            className="w-4 h-4 accent-[#E5B84B]"
          />
          <span>Hiển thị trên trang Nạp Tiền</span>
        </label>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className="flex-1 h-11 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer"
          >
            {busy ? 'Đang lưu...' : form.id ? 'Cập Nhật Bank' : 'Thêm Bank Ngay'}
          </button>
          {form.id && (
            <button
              type="button"
              onClick={() =>
                setForm({
                  bankName: '',
                  bankCode: 'MB',
                  accountNumber: '',
                  accountHolder: '',
                  branch: '',
                  transferPrefix: 'NAPSHOP',
                  active: true,
                })
              }
              className="px-4 h-11 rounded-xl border border-white/15 text-sm text-slate-300 cursor-pointer"
            >
              Hủy
            </button>
          )}
        </div>
      </form>

      <div className="xl:col-span-7 space-y-4">
        <h2 className="font-display font-bold text-xl text-white">Danh Sách Tài Khoản Bank Đang Cấu Hình ({state.banks.length})</h2>
        {state.banks.map((b) => (
          <div key={b.id} className="rounded-2xl bg-[#111622] border border-white/10 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#E5B84B]" />
                <span className="font-display font-bold text-lg text-white">{b.bankName}</span>
                <span className="font-mono text-xs text-[#FFE7A8]">({b.bankCode})</span>
              </div>
              <div className="font-mono text-base text-white">STK: {b.accountNumber} · {b.accountHolder}</div>
              <div className="text-xs text-slate-400">
                Chi nhánh: {b.branch || 'Toàn quốc'} · Cú pháp tự động: <strong className="font-mono text-emerald-400">{b.transferPrefix} [username]</strong>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setForm(b)}
                className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/15 text-sm font-semibold text-white cursor-pointer"
              >
                Sửa
              </button>
              <button
                type="button"
                onClick={() => handleDelete(b.id)}
                className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= 7. USERS, VIP & AFFILIATE MANAGER ================= */
export function AdminUsersVipPage({
  state,
  onReload,
}: {
  state: AdminStatePayload;
  onReload: () => Promise<void>;
}) {
  const { notify } = useStore();
  const [search, setSearch] = useState('');
  const [adjustUser, setAdjustUser] = useState<UserPublic | null>(null);
  const [delta, setDelta] = useState(100_000);
  const [reason, setReason] = useState('Thưởng sự kiện từ Quản trị viên');
  const [busy, setBusy] = useState(false);

  const filtered = state.users.filter(
    (u) =>
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleBalanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustUser) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/users/${adjustUser.id}/balance`, {
        method: 'POST',
        body: { delta: Number(delta), reason },
      });
      setAdjustUser(null);
      await onReload();
      notify('success', `Đã điều chỉnh số dư cho ${adjustUser.username}`);
    } catch (err) {
      notify('error', 'Lỗi điều chỉnh số dư', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const quickUpdateUser = async (userId: string, patch: Partial<{ vipLevel: number; affiliateRate: number; locked: boolean; role: UserRole }>) => {
    try {
      await apiRequest(`/api/admin/users/${userId}`, { method: 'PUT', body: patch });
      await onReload();
      notify('success', 'Đã cập nhật thông tin thành viên');
    } catch (err) {
      notify('error', 'Lỗi cập nhật', (err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-white">Quản Lý Thành Viên, Hạng VIP & CTV ({state.users.length})</h2>
          <p className="text-sm text-slate-400 mt-1">Cộng/trừ số dư lưu sao kê, nâng hạ hạng VIP, cài % hoa hồng Affiliate và phân quyền.</p>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo username hoặc email..."
          className="h-11 px-4 rounded-xl bg-[#111622] border border-white/15 text-sm text-white w-72"
        />
      </div>

      <div className="rounded-2xl bg-[#111622] border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 uppercase bg-white/[0.03] border-b border-white/10">
              <tr>
                <th className="py-4 px-5">Thành Viên</th>
                <th className="py-4 px-4 text-right">Số Dư / Tổng Nạp</th>
                <th className="py-4 px-4">Hạng VIP</th>
                <th className="py-4 px-4">Hoa Hồng (%)</th>
                <th className="py-4 px-4">Quyền Hạn</th>
                <th className="py-4 px-5 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.02]">
                  <td className="py-4 px-5">
                    <div className="font-bold text-white flex items-center gap-2">
                      <span>{u.username}</span>
                      {u.locked && <span className="text-xs text-rose-400">(Đã khóa)</span>}
                    </div>
                    <div className="text-xs text-slate-400">{u.email} · Đã mời: {u.invitedCount}</div>
                  </td>
                  <td className="py-4 px-4 text-right font-mono tabular-nums">
                    <div className="text-base font-bold text-[#FFE7A8]">{formatVnd(u.balance)}</div>
                    <div className="text-xs text-slate-400">Nạp: {formatVnd(u.totalDeposited)}</div>
                  </td>
                  <td className="py-4 px-4">
                    <select
                      value={u.vipLevel}
                      onChange={(e) => quickUpdateUser(u.id, { vipLevel: Number(e.target.value) })}
                      className="h-9 px-2.5 rounded-lg bg-[#0B0F19] border border-white/15 text-xs text-white"
                    >
                      {[0, 1, 2, 3, 4, 5].map((lv) => (
                        <option key={lv} value={lv}>
                          VIP {lv}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-4 px-4">
                    <input
                      type="number"
                      min={0}
                      max={30}
                      defaultValue={u.affiliateRate}
                      onBlur={(e) => quickUpdateUser(u.id, { affiliateRate: Number(e.target.value) })}
                      className="w-20 h-9 px-2.5 rounded-lg bg-white/[0.05] border border-white/15 font-mono text-sm text-white"
                    />
                  </td>
                  <td className="py-4 px-4">
                    <select
                      value={u.role}
                      disabled={u.id === 'usr_root_01'}
                      onChange={(e) => quickUpdateUser(u.id, { role: e.target.value as UserRole })}
                      className="h-9 px-2.5 rounded-lg bg-[#0B0F19] border border-white/15 text-xs text-white disabled:opacity-50"
                    >
                      <option value="user">Khách hàng</option>
                      <option value="ctv">CTV Affiliate</option>
                      <option value="admin">Admin phụ</option>
                    </select>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustUser(u);
                          setDelta(100_000);
                          setReason('Điều chỉnh số dư từ Quản trị viên');
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#E5B84B] text-[#090B10] font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Wallet className="w-3.5 h-3.5" /> +/- Tiền
                      </button>
                      {u.id !== 'usr_root_01' && (
                        <button
                          type="button"
                          onClick={() => quickUpdateUser(u.id, { locked: !u.locked })}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                            u.locked ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {u.locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                          <span>{u.locked ? 'Mở' : 'Khóa'}</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Balance Modal */}
      {adjustUser && (
        <div className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleBalanceSubmit}
            className="w-full max-w-md rounded-2xl bg-[#111622] border border-white/15 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-xl text-white">Cộng / Trừ Số Dư · {adjustUser.username}</h3>
              <button type="button" onClick={() => setAdjustUser(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-sm text-slate-400">
              Số dư hiện tại: <strong className="font-mono text-[#FFE7A8]">{formatVnd(adjustUser.balance)}</strong>
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Số tiền (+ để cộng, - để trừ)</label>
              <input
                type="number"
                required
                value={delta}
                onChange={(e) => setDelta(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 font-mono text-base font-bold text-white"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Lý do lưu vào sao kê khách hàng</label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer"
            >
              {busy ? 'Đang thực hiện...' : 'Xác Nhận Điều Chỉnh'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/* ================= 8. TICKETS MANAGER ================= */
export function AdminTicketsPage({
  state,
  onReload,
}: {
  state: AdminStatePayload;
  onReload: () => Promise<void>;
}) {
  const { notify } = useStore();
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [statuses, setStatuses] = useState<Record<string, TicketStatus>>({});

  const sendReply = async (id: string, currentStatus: TicketStatus) => {
    try {
      await apiRequest(`/api/admin/tickets/${id}/reply`, {
        method: 'POST',
        body: {
          content: replies[id] || '',
          status: statuses[id] || currentStatus,
        },
      });
      setReplies({ ...replies, [id]: '' });
      await onReload();
      notify('success', 'Đã gửi phản hồi bảo hành & báo chuông khách hàng!');
    } catch (err) {
      notify('error', 'Lỗi phản hồi ticket', (err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-white">Quản Lý Phiếu Bảo Hành & Khiếu Nại ({state.tickets.length})</h2>
        <p className="text-sm text-slate-400 mt-1">Phản hồi trực tiếp tới khách hàng và cập nhật tiến trình giải quyết bảo hành 1 đổi 1.</p>
      </div>

      <div className="space-y-5">
        {state.tickets.map((t) => (
          <div key={t.id} className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="font-mono text-sm font-bold text-[#FFE7A8]">
                  {t.ticketCode} · Đơn liên kết: {t.orderRef} · Khách: {t.username}
                </div>
                <h3 className="font-display font-bold text-lg text-white mt-0.5">{t.subject}</h3>
              </div>
              <select
                value={statuses[t.id] || t.status}
                onChange={(e) => setStatuses({ ...statuses, [t.id]: e.target.value as TicketStatus })}
                className="h-10 px-3 rounded-lg bg-[#0B0F19] border border-white/15 text-sm text-white"
              >
                <option value="open">Đang chờ tiếp nhận</option>
                <option value="in_progress">Đang xử lý</option>
                <option value="resolved">Đã giải quyết</option>
              </select>
            </div>

            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {t.messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-xl text-sm ${
                    m.sender === 'admin'
                      ? 'bg-[#E5B84B]/12 border border-[#E5B84B]/30 text-white'
                      : 'bg-black/35 border border-white/8 text-slate-200'
                  }`}
                >
                  <div className="flex justify-between text-xs mb-1">
                    <strong className="text-[#FFE7A8]">{m.senderName}</strong>
                    <span className="text-slate-500">{timeAgoVi(m.createdAt)}</span>
                  </div>
                  <p>{m.content}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={replies[t.id] || ''}
                onChange={(e) => setReplies({ ...replies, [t.id]: e.target.value })}
                placeholder="Nhập câu trả lời gửi về tài khoản khách hàng..."
                className="flex-1 h-11 px-4 rounded-xl bg-white/[0.05] border border-white/15 text-sm text-white"
              />
              <button
                type="button"
                onClick={() => sendReply(t.id, t.status)}
                className="px-6 h-11 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" /> Gửi & Lưu Trạng Thái
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= 9. MARKETING: BANNERS, FLASH SALE & POPUP ================= */
export function AdminMarketingPage({
  state,
  onReload,
}: {
  state: AdminStatePayload;
  onReload: () => Promise<void>;
}) {
  const { notify } = useStore();
  const [banners, setBanners] = useState<BannerSlide[]>(state.banners);
  const [marqueeText, setMarqueeText] = useState(state.brand.marqueeItems.join('\n'));
  const [flashSale, setFlashSale] = useState(state.flashSale);
  const [popup, setPopup] = useState(state.welcomePopup);
  const [busy, setBusy] = useState(false);

  const addBanner = () => {
    setBanners([
      ...banners,
      {
        id: `bnr_${Date.now()}`,
        eyebrow: 'Ưu đãi đặc biệt',
        title: 'Banner Khuyến Mãi Mới',
        subtitle: 'Nhập mô tả chi tiết cho chương trình ưu đãi.',
        ctaLabel: 'Khám Phá Ngay',
        ctaRoute: '/accounts',
        image: '/src/assets/images/hero_banner_esports_1795944418372.jpg',
        order: banners.length + 1,
        active: true,
      },
    ]);
  };

  const handleSave = async () => {
    setBusy(true);
    try {
      await apiRequest('/api/admin/marketing', {
        method: 'PUT',
        body: {
          banners,
          marqueeItems: marqueeText.split('\n').map((s) => s.trim()).filter(Boolean),
          flashSale,
          welcomePopup: popup,
        },
      });
      await onReload();
      notify('success', 'Đã lưu toàn bộ cấu hình Banner, Marquee, Flash Sale & Popup!');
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
          <h2 className="font-display font-bold text-2xl text-white">Quản Lý Banner, Flash Sale, Tin Chạy & Popup</h2>
          <p className="text-sm text-slate-400 mt-1">Chỉnh sửa trực quan các khu vực hiển thị nổi bật trên Trang Chủ.</p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleSave}
          className="px-7 py-3 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
        >
          {busy ? 'Đang lưu...' : 'Lưu Toàn Bộ Cấu Hình'}
        </button>
      </div>

      {/* Flash Sale & Marquee */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-lg text-white">Đồng Hồ Flash Sale</h3>
            <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
              <input
                type="checkbox"
                checked={flashSale.active}
                onChange={(e) => setFlashSale({ ...flashSale, active: e.target.checked })}
                className="w-4 h-4 accent-[#E5B84B]"
              />
              <span>Hiển thị Flash Sale</span>
            </label>
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1">Tiêu đề Flash Sale</label>
            <input
              type="text"
              value={flashSale.title}
              onChange={(e) => setFlashSale({ ...flashSale, title: e.target.value })}
              className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1">Thời điểm kết thúc đếm ngược</label>
            <input
              type="datetime-local"
              value={flashSale.endsAt.slice(0, 16)}
              onChange={(e) => setFlashSale({ ...flashSale, endsAt: new Date(e.target.value).toISOString() })}
              className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-3">
          <h3 className="font-display font-bold text-lg text-white">Thanh Chữ Chạy Khuyến Mãi (Marquee)</h3>
          <p className="text-xs text-slate-400">Mỗi dòng tương ứng 1 thông báo chạy ngang trên trang chủ.</p>
          <textarea
            rows={5}
            value={marqueeText}
            onChange={(e) => setMarqueeText(e.target.value)}
            className="w-full p-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
          />
        </div>
      </div>

      {/* Welcome Popup Editor */}
      <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-white">Bảng Thông Báo Khi Vào Website (Welcome Popup)</h3>
          <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
            <input
              type="checkbox"
              checked={popup.enabled}
              onChange={(e) => setPopup({ ...popup, enabled: e.target.checked })}
              className="w-4 h-4 accent-[#E5B84B]"
            />
            <span>Bật Popup chào mừng</span>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            value={popup.title}
            onChange={(e) => setPopup({ ...popup, title: e.target.value })}
            placeholder="Tiêu đề Popup"
            className="h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
          />
          <input
            type="text"
            value={popup.subtitle}
            onChange={(e) => setPopup({ ...popup, subtitle: e.target.value })}
            placeholder="Tiêu đề phụ"
            className="h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
          />
          <input
            type="text"
            value={popup.ctaLabel}
            onChange={(e) => setPopup({ ...popup, ctaLabel: e.target.value })}
            placeholder="Nhãn nút CTA"
            className="h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
          />
          <input
            type="text"
            value={popup.ctaRoute}
            onChange={(e) => setPopup({ ...popup, ctaRoute: e.target.value })}
            placeholder="Đường dẫn (VD: /vouchers)"
            className="h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 font-mono text-sm text-white"
          />
        </div>
        <textarea
          rows={3}
          value={popup.content}
          onChange={(e) => setPopup({ ...popup, content: e.target.value })}
          className="w-full p-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
        />
      </div>

      {/* Banners List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-xl text-white">Danh Sách Banner Slider ({banners.length})</h3>
          <button
            type="button"
            onClick={addBanner}
            className="px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/15 text-sm font-semibold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Thêm Slide Banner
          </button>
        </div>

        <div className="space-y-4">
          {banners.map((b, i) => (
            <div key={b.id} className="rounded-2xl bg-[#111622] border border-white/10 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-[#FFE7A8]">Slide #{i + 1}</span>
                <button
                  type="button"
                  onClick={() => setBanners(banners.filter((x) => x.id !== b.id))}
                  className="text-rose-400 hover:text-rose-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Xóa slide
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={b.title}
                  onChange={(e) => {
                    const next = [...banners];
                    next[i] = { ...b, title: e.target.value };
                    setBanners(next);
                  }}
                  placeholder="Tiêu đề chính"
                  className="h-10 px-3 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
                />
                <input
                  type="text"
                  value={b.eyebrow}
                  onChange={(e) => {
                    const next = [...banners];
                    next[i] = { ...b, eyebrow: e.target.value };
                    setBanners(next);
                  }}
                  placeholder="Dòng mô tả nhỏ trên tiêu đề"
                  className="h-10 px-3 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
                />
                <input
                  type="text"
                  value={b.subtitle}
                  onChange={(e) => {
                    const next = [...banners];
                    next[i] = { ...b, subtitle: e.target.value };
                    setBanners(next);
                  }}
                  placeholder="Mô tả chi tiết"
                  className="h-10 px-3 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
                />
                <input
                  type="text"
                  value={b.image}
                  onChange={(e) => {
                    const next = [...banners];
                    next[i] = { ...b, image: e.target.value };
                    setBanners(next);
                  }}
                  placeholder="URL hình ảnh Banner"
                  className="h-10 px-3 rounded-lg bg-white/[0.05] border border-white/15 font-mono text-xs text-white"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================= 10. TOP NẠP & REVIEWS MANAGER ================= */
export function AdminTopReviewsPage({
  state,
  onReload,
}: {
  state: AdminStatePayload;
  onReload: () => Promise<void>;
}) {
  const { notify } = useStore();
  const [rewards, setRewards] = useState(state.topRewards);

  const saveRewards = async () => {
    try {
      await apiRequest('/api/admin/top-reviews', { method: 'PUT', body: { topRewards: rewards } });
      await onReload();
      notify('success', 'Đã cập nhật phần thưởng đua Top!');
    } catch (err) {
      notify('error', 'Lỗi lưu phần thưởng', (err as Error).message);
    }
  };

  const resetPeriod = async (kind: 'resetWeekly' | 'resetMonthly') => {
    try {
      await apiRequest('/api/admin/top-reviews', { method: 'PUT', body: { [kind]: true } });
      await onReload();
      notify('success', kind === 'resetWeekly' ? 'Đã Reset Top Nạp Tuần!' : 'Đã Reset Top Nạp Tháng!');
    } catch (err) {
      notify('error', 'Không thể reset', (err as Error).message);
    }
  };

  const toggleReview = async (id: string) => {
    await apiRequest('/api/admin/top-reviews', { method: 'PUT', body: { toggleReviewId: id } });
    await onReload();
    notify('success', 'Đã cập nhật trạng thái hiển thị đánh giá');
  };

  const deleteReview = async (id: string) => {
    await apiRequest('/api/admin/top-reviews', { method: 'PUT', body: { deleteReviewId: id } });
    await onReload();
    notify('info', 'Đã xóa đánh giá');
  };

  return (
    <div className="space-y-8">
      <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-white">Cấu Hình Phần Thưởng & Reset Đua Top Nạp</h2>
            <p className="text-sm text-slate-400">Thiết lập quà Top 1–2–3 Tuần/Tháng hiển thị trực tiếp trên Trang Chủ.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => resetPeriod('resetWeekly')}
              className="px-4 py-2 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Reset Top Tuần
            </button>
            <button
              type="button"
              onClick={() => resetPeriod('resetMonthly')}
              className="px-4 py-2 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Reset Top Tháng
            </button>
            <button
              type="button"
              onClick={saveRewards}
              className="px-5 py-2 rounded-lg bg-[#E5B84B] text-[#090B10] text-sm font-bold cursor-pointer"
            >
              Lưu Phần Thưởng
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {rewards.map((r, i) => (
            <div key={r.rank} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-4 rounded-xl bg-white/[0.03] border border-white/8">
              <div className="md:col-span-2 font-display font-bold text-base text-[#FFE7A8]">Hạng Top {r.rank}</div>
              <div className="md:col-span-5">
                <label className="block text-xs text-slate-400 mb-1">Phần thưởng Top Tuần</label>
                <input
                  type="text"
                  value={r.weeklyReward}
                  onChange={(e) => {
                    const next = [...rewards];
                    next[i] = { ...r, weeklyReward: e.target.value };
                    setRewards(next);
                  }}
                  className="w-full h-10 px-3 rounded-lg bg-black/40 border border-white/15 text-sm text-white"
                />
              </div>
              <div className="md:col-span-5">
                <label className="block text-xs text-slate-400 mb-1">Phần thưởng Top Tháng</label>
                <input
                  type="text"
                  value={r.monthlyReward}
                  onChange={(e) => {
                    const next = [...rewards];
                    next[i] = { ...r, monthlyReward: e.target.value };
                    setRewards(next);
                  }}
                  className="w-full h-10 px-3 rounded-lg bg-black/40 border border-white/15 text-sm text-white"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reviews Moderation */}
      <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-4">
        <h2 className="font-display font-bold text-xl text-white">Kiểm Duyệt Đánh Giá Khách Hàng ({state.reviews.length})</h2>
        <div className="space-y-3">
          {state.reviews.map((rev) => (
            <div key={rev.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/8 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2 text-sm">
                  <strong className="text-white">{rev.username}</strong>
                  <span className="text-slate-400">· {rev.itemLabel}</span>
                  <span className="text-[#E5B84B] flex items-center gap-0.5 font-mono text-xs">
                    <Star className="w-3.5 h-3.5 fill-[#E5B84B]" /> {rev.rating}/5
                  </span>
                </div>
                <p className="text-sm text-slate-300">{rev.comment}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleReview(rev.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                    rev.approved ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {rev.approved ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  <span>{rev.approved ? 'Đang hiện' : 'Đang ẩn'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteReview(rev.id)}
                  className="px-3 py-2 rounded-lg bg-rose-500/15 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

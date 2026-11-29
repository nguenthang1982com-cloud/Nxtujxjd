import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  CreditCard,
  Edit3,
  KeyRound,
  Plus,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest, copyToClipboard, formatVnd, timeAgoVi } from '../../lib/api';
import type {
  AccountSegment,
  AdminStatePayload,
  GameAccountRecord,
  ServiceOrderStatus,
  ServicePackageRecord,
  TelcoRate,
} from '../../types';

/* ================= 1. DASHBOARD ================= */
export function AdminDashboardPage({
  state,
  onNavigate,
}: {
  state: AdminStatePayload;
  onNavigate: (path: string) => void;
}) {
  const { kpis } = state;
  const maxVal = Math.max(1, ...kpis.revenueSeries.map((s) => s.value));

  return (
    <div className="space-y-8">
      {/* 4 Big KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-2">
          <div className="flex items-center justify-between text-sm text-slate-400">
            <span>Doanh Thu Hôm Nay</span>
            <TrendingUp className="w-5 h-5 text-[#E5B84B]" />
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-[#FFE7A8]">
            {formatVnd(kpis.revenueToday)}
          </div>
          <div className="text-sm text-slate-400">
            Tháng này: <strong className="font-mono text-white">{formatVnd(kpis.revenueMonth)}</strong>
          </div>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-2">
          <div className="flex items-center justify-between text-sm text-slate-400">
            <span>Tổng Thành Viên</span>
            <Users className="w-5 h-5 text-sky-400" />
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-white">
            {kpis.totalMembers.toLocaleString('vi-VN')}
          </div>
          <div className="text-sm text-emerald-400">{state.users.length} tài khoản hoạt động gần đây</div>
        </div>

        <div
          onClick={() => onNavigate('/admin/orders')}
          className="rounded-2xl bg-[#111622] border border-white/10 hover:border-[#E5B84B]/45 p-6 space-y-2 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-sm text-slate-400">
            <span>Đơn & Ticket Chờ Xử Lý</span>
            <ShoppingBag className="w-5 h-5 text-amber-400" />
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-amber-300">
            {kpis.pendingOrders + kpis.pendingTickets}
          </div>
          <div className="text-sm text-slate-400">
            {kpis.pendingOrders} đơn dịch vụ · {kpis.pendingTickets} phiếu bảo hành
          </div>
        </div>

        <div
          onClick={() => onNavigate('/admin/deposits')}
          className="rounded-2xl bg-[#111622] border border-white/10 hover:border-[#E5B84B]/45 p-6 space-y-2 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-sm text-slate-400">
            <span>Thẻ / Bank Chờ Duyệt</span>
            <CreditCard className="w-5 h-5 text-rose-400" />
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-rose-300">{kpis.pendingDeposits}</div>
          <div className="text-sm text-slate-400">Bấm để duyệt cộng tiền tự động</div>
        </div>
      </div>

      {/* Revenue Bar Chart + Urgent Queue */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-xl text-white">Biểu Đồ Doanh Thu 7 Ngày Gần Nhất</h2>
              <p className="text-sm text-slate-400 mt-0.5">Tổng hợp doanh số bán Acc, dịch vụ Cày Thuê & Kho Key</p>
            </div>
          </div>

          <div className="h-[260px] flex items-end justify-between gap-3 sm:gap-5 pt-6">
            {kpis.revenueSeries.map((pt) => {
              const hPct = Math.max(10, Math.round((pt.value / maxVal) * 100));
              return (
                <div key={pt.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono text-xs text-slate-300">
                    {(pt.value / 1_000_000).toFixed(1)}M
                  </span>
                  <div className="w-full max-w-[64px] bg-white/[0.05] rounded-t-xl h-[190px] flex items-end overflow-hidden">
                    <div
                      className="w-full rounded-t-xl bg-gradient-to-t from-[#B88628] to-[#F3CF6E] transition-all duration-500"
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-slate-300">{pt.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="xl:col-span-4 rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-4">
          <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <span>Việc Cần Xử Lý Ngay</span>
          </h2>
          <div className="space-y-3">
            {[
              {
                label: 'Lệnh nạp Thẻ / Bank đang chờ duyệt',
                count: kpis.pendingDeposits,
                path: '/admin/deposits',
                cta: 'Duyệt nạp ngay',
              },
              {
                label: 'Đơn cày thuê / nạp game đang mở',
                count: kpis.pendingOrders,
                path: '/admin/orders',
                cta: 'Cập nhật tiến độ',
              },
              {
                label: 'Phiếu bảo hành / khiếu nại chưa đóng',
                count: kpis.pendingTickets,
                path: '/admin/tickets',
                cta: 'Phản hồi khách',
              },
            ].map((item) => (
              <div key={item.label} className="p-4 rounded-xl bg-white/[0.03] border border-white/8 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-slate-200">{item.label}</span>
                  <span className="font-mono text-base font-bold text-[#FFE7A8]">{item.count}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  className="w-full py-2 rounded-lg bg-white/[0.07] hover:bg-[#E5B84B] hover:text-[#090B10] text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  {item.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= 2. ACCOUNTS MANAGER ================= */
export function AdminAccountsPage({
  state,
  onReload,
}: {
  state: AdminStatePayload;
  onReload: () => Promise<void>;
}) {
  const { notify } = useStore();
  const [editing, setEditing] = useState<Partial<GameAccountRecord> | null>(null);
  const [imagesText, setImagesText] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [specsText, setSpecsText] = useState('');
  const [busy, setBusy] = useState(false);

  const openCreate = () => {
    setEditing({
      code: `#MS${Math.floor(9100 + Math.random() * 899)}`,
      title: '',
      game: 'Liên Quân Mobile',
      segment: 'vip',
      rank: 'Cao Thủ',
      originalPrice: 1_500_000,
      price: 990_000,
      flashSale: false,
      cleanInfo: true,
      warrantyText: 'Bảo hành 1 đổi 1 trọn đời',
      status: 'available',
      credentials: { loginUser: '', loginPass: '', securityNote: 'Trắng thông tin, đổi mật khẩu ngay.' },
    });
    setImagesText('/src/assets/images/card_moba_vip_1795944417147.jpg');
    setHighlightsText('Trắng thông tin, Skin VIP, Bảo hành 1 đổi 1');
    setSpecsText('Tựa game: Liên Quân Mobile\nMức Rank: Cao Thủ\nBảo mật: Trắng thông tin');
  };

  const openEdit = (acc: GameAccountRecord) => {
    setEditing({ ...acc, credentials: { ...acc.credentials } });
    setImagesText(acc.images.join('\n'));
    setHighlightsText(acc.highlights.join(', '));
    setSpecsText(
      Object.entries(acc.specs)
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n')
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      const specs: Record<string, string> = {};
      for (const line of specsText.split('\n')) {
        const idx = line.indexOf(':');
        if (idx > 0) {
          specs[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
        }
      }
      const payload = {
        ...editing,
        images: imagesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        highlights: highlightsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        specs,
      };
      if (editing.id) {
        await apiRequest(`/api/admin/accounts/${editing.id}`, { method: 'PUT', body: payload });
        notify('success', `Đã cập nhật Acc ${editing.code}`);
      } else {
        await apiRequest('/api/admin/accounts', { method: 'POST', body: payload });
        notify('success', `Đã thêm Acc mới ${editing.code}`);
      }
      setEditing(null);
      await onReload();
    } catch (err) {
      notify('error', 'Lỗi lưu tài khoản', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string, code: string) => {
    try {
      await apiRequest(`/api/admin/accounts/${id}`, { method: 'DELETE' });
      await onReload();
      notify('success', `Đã xóa Acc ${code}`);
    } catch (err) {
      notify('error', 'Không thể xóa', (err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-white">Quản Lý Kho Tài Khoản Game ({state.accounts.length})</h2>
          <p className="text-sm text-slate-400 mt-1">Thêm, chỉnh sửa thông số, nhiều ảnh, giá sale và tài khoản bàn giao tự động.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-5 py-3 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          <span>Thêm Acc Game Mới</span>
        </button>
      </div>

      <div className="rounded-2xl bg-[#111622] border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 uppercase bg-white/[0.03] border-b border-white/10">
              <tr>
                <th className="py-4 px-5">Mã Acc & Tiêu Đề</th>
                <th className="py-4 px-4">Game / Phân Khúc</th>
                <th className="py-4 px-4 text-right">Giá Bán</th>
                <th className="py-4 px-4">Trạng Thái</th>
                <th className="py-4 px-5 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {state.accounts.map((acc) => (
                <tr key={acc.id} className="hover:bg-white/[0.02]">
                  <td className="py-4 px-5 max-w-[360px]">
                    <div className="font-mono text-sm font-bold text-[#FFE7A8]">
                      {acc.code} {acc.flashSale && <span className="text-rose-400 ml-2">· Flash Sale</span>}
                    </div>
                    <div className="text-white font-medium truncate mt-0.5">{acc.title}</div>
                    <div className="font-mono text-xs text-slate-400 mt-0.5">
                      TK: {acc.credentials.loginUser} / MK: {acc.credentials.loginPass}
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="text-white font-medium">{acc.game}</div>
                    <div className="text-xs text-slate-400">{acc.rank} · {acc.segment.toUpperCase()}</div>
                  </td>
                  <td className="py-4 px-4 text-right font-mono tabular-nums">
                    <div className="text-base font-bold text-[#E5B84B]">{formatVnd(acc.price)}</div>
                    <div className="text-xs text-slate-500 line-through">{formatVnd(acc.originalPrice)}</div>
                  </td>
                  <td className="py-4 px-4">
                    <span
                      className={`text-sm font-semibold ${
                        acc.status === 'available'
                          ? 'text-emerald-400'
                          : acc.status === 'sold'
                            ? 'text-amber-400'
                            : 'text-slate-400'
                      }`}
                    >
                      {acc.status === 'available' ? 'Đang bán' : acc.status === 'sold' ? 'Đã bán' : 'Đang ẩn'}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(acc)}
                        className="px-3.5 py-2 rounded-lg bg-white/[0.07] hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" /> Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(acc.id, acc.code)}
                        className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Account Modal */}
      {editing && (
        <div className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="w-full max-w-3xl rounded-2xl bg-[#111622] border border-white/15 p-6 sm:p-8 space-y-5 my-8 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-display font-bold text-xl text-white">
                {editing.id ? `Chỉnh Sửa Tài Khoản ${editing.code}` : 'Thêm Tài Khoản Game Mới'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1.5">Mã số (#MS)</label>
                <input
                  type="text"
                  required
                  value={editing.code || ''}
                  onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 font-mono text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1.5">Tựa Game</label>
                <input
                  type="text"
                  required
                  value={editing.game || ''}
                  onChange={(e) => setEditing({ ...editing, game: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1.5">Phân khúc</label>
                <select
                  value={editing.segment || 'vip'}
                  onChange={(e) => setEditing({ ...editing, segment: e.target.value as AccountSegment })}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#0B0F19] border border-white/15 text-sm text-white"
                >
                  <option value="vip">Acc VIP Chọn Lọc</option>
                  <option value="sale">Acc Siêu Sale</option>
                  <option value="clean">Acc Trắng Thông Tin</option>
                  <option value="random">Túi Mù / Acc Random</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-300 mb-1.5">Tiêu đề hiển thị *</label>
              <input
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1.5">Rank / Cấp độ</label>
                <input
                  type="text"
                  value={editing.rank || ''}
                  onChange={(e) => setEditing({ ...editing, rank: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1.5">Giá gốc (VNĐ)</label>
                <input
                  type="number"
                  value={editing.originalPrice || 0}
                  onChange={(e) => setEditing({ ...editing, originalPrice: Number(e.target.value) })}
                  className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 font-mono text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1.5">Giá bán (VNĐ)</label>
                <input
                  type="number"
                  required
                  value={editing.price || 0}
                  onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                  className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 font-mono text-sm text-[#FFE7A8]"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1.5">Trạng thái</label>
                <select
                  value={editing.status || 'available'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as 'available' | 'sold' | 'hidden' })}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#0B0F19] border border-white/15 text-sm text-white"
                >
                  <option value="available">Đang bán</option>
                  <option value="sold">Đã bán</option>
                  <option value="hidden">Ẩn khỏi shop</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.flashSale)}
                  onChange={(e) => setEditing({ ...editing, flashSale: e.target.checked })}
                  className="w-4 h-4 accent-[#E5B84B]"
                />
                <span>Đưa vào khu Flash Sale Giờ Vàng</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.cleanInfo !== false}
                  onChange={(e) => setEditing({ ...editing, cleanInfo: e.target.checked })}
                  className="w-4 h-4 accent-[#E5B84B]"
                />
                <span>Nhãn Trắng Thông Tin</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1.5">Danh sách URL ảnh (mỗi dòng 1 ảnh)</label>
                <textarea
                  rows={3}
                  value={imagesText}
                  onChange={(e) => setImagesText(e.target.value)}
                  className="w-full p-3 rounded-lg bg-white/[0.05] border border-white/15 font-mono text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1.5">Thông số chi tiết (Dạng Tên: Giá trị)</label>
                <textarea
                  rows={3}
                  value={specsText}
                  onChange={(e) => setSpecsText(e.target.value)}
                  className="w-full p-3 rounded-lg bg-white/[0.05] border border-white/15 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-300 mb-1.5">Tag nổi bật (cách nhau dấu phẩy)</label>
              <input
                type="text"
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
              />
            </div>

            {/* Delivery Credentials */}
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-3">
              <div className="text-sm font-bold text-[#FFE7A8]">Thông Tin Tài Khoản Bàn Giao Tự Động (Chỉ hiển thị cho người mua)</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Tài khoản đăng nhập game..."
                  value={editing.credentials?.loginUser || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      credentials: { ...(editing.credentials || { loginUser: '', loginPass: '', securityNote: '' }), loginUser: e.target.value },
                    })
                  }
                  className="h-11 px-3.5 rounded-lg bg-black/40 border border-white/15 font-mono text-sm text-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Mật khẩu game..."
                  value={editing.credentials?.loginPass || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      credentials: { ...(editing.credentials || { loginUser: '', loginPass: '', securityNote: '' }), loginPass: e.target.value },
                    })
                  }
                  className="h-11 px-3.5 rounded-lg bg-black/40 border border-white/15 font-mono text-sm text-white"
                />
              </div>
              <input
                type="text"
                placeholder="Ghi chú bảo mật / Mail gốc..."
                value={editing.credentials?.securityNote || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    credentials: { ...(editing.credentials || { loginUser: '', loginPass: '', securityNote: '' }), securityNote: e.target.value },
                  })
                }
                className="w-full h-11 px-3.5 rounded-lg bg-black/40 border border-white/15 text-sm text-white"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-5 py-2.5 rounded-xl border border-white/15 text-sm font-semibold text-slate-300 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-7 py-2.5 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Đang lưu...' : 'Lưu Tài Khoản'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ================= 3. SERVICES & KEY STOCK MANAGER ================= */
export function AdminServicesKeysPage({
  state,
  onReload,
}: {
  state: AdminStatePayload;
  onReload: () => Promise<void>;
}) {
  const { notify } = useStore();
  const [editing, setEditing] = useState<Partial<ServicePackageRecord> | null>(null);
  const [keyStockText, setKeyStockText] = useState('');
  const [busy, setBusy] = useState(false);

  const openCreate = () => {
    setEditing({
      kind: 'boosting',
      zone: 'Cày Rank',
      game: 'Liên Quân Mobile',
      title: '',
      subtitle: '',
      price: 250_000,
      estimatedTime: '6 – 12 giờ',
      image: '/src/assets/images/card_moba_vip_1795944417147.jpg',
      requiresPassword: true,
      requiresServer: true,
      requiresLoginPortal: true,
      servers: ['Việt Nam'],
      loginPortals: ['Garena', 'Facebook'],
      addons: [],
      featured: true,
      active: true,
      keyStock: [],
    });
    setKeyStockText('');
  };

  const openEdit = (srv: ServicePackageRecord) => {
    setEditing({ ...srv });
    setKeyStockText((srv.keyStock || []).join('\n'));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      const payload = {
        ...editing,
        keyStock: keyStockText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (editing.id) {
        await apiRequest(`/api/admin/services/${editing.id}`, { method: 'PUT', body: payload });
        notify('success', 'Đã cập nhật gói dịch vụ / kho Key');
      } else {
        await apiRequest('/api/admin/services', { method: 'POST', body: payload });
        notify('success', 'Đã tạo gói dịch vụ mới');
      }
      setEditing(null);
      await onReload();
    } catch (err) {
      notify('error', 'Lỗi lưu dịch vụ', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/admin/services/${id}`, { method: 'DELETE' });
      await onReload();
      notify('success', 'Đã xóa dịch vụ');
    } catch (err) {
      notify('error', 'Không thể xóa', (err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-white">Quản Lý Dịch Vụ & Kho Key Bản Quyền ({state.services.length})</h2>
          <p className="text-sm text-slate-400 mt-1">Tùy biến gói Cày Thuê, Nạp Game, cấu hình Form nhập liệu và quản lý kho mã Key xuất tự động 0 giây.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-5 py-3 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          <span>Thêm Gói Dịch Vụ / Key</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {state.services.map((srv) => (
          <div key={srv.id} className="rounded-2xl bg-[#111622] border border-white/10 p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#FFE7A8]">
                  {srv.kind === 'key' ? 'KHO KEY 0 GIÂY' : srv.kind === 'topup' ? 'NẠP GAME' : 'CÀY THUÊ'} · {srv.game} · {srv.zone}
                </div>
                <h3 className="font-display font-bold text-lg text-white mt-1">{srv.title}</h3>
                <p className="text-sm text-slate-400 mt-1">{srv.subtitle}</p>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-lg font-bold text-[#E5B84B]">{formatVnd(srv.price)}</div>
                <div className="text-xs text-slate-400 mt-0.5">{srv.estimatedTime}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/8 text-xs">
              <div className="text-slate-300">
                {srv.kind === 'key' ? (
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <KeyRound className="w-4 h-4" /> Kho còn {srv.keyStock.length} mã Key sẵn sàng
                  </span>
                ) : (
                  <span>
                    Form: {srv.requiresPassword ? 'Cần Mật khẩu' : 'Chỉ cần UID'} · {srv.addons.length} Add-on
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(srv)}
                  className="px-3.5 py-2 rounded-lg bg-white/[0.08] hover:bg-white/15 text-white font-semibold cursor-pointer"
                >
                  Chỉnh Sửa / Kho Key
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(srv.id)}
                  className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="w-full max-w-2xl rounded-2xl bg-[#111622] border border-white/15 p-6 sm:p-7 space-y-4 my-8 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display font-bold text-xl text-white">Cấu Hình Gói Dịch Vụ & Kho Key</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1">Loại dịch vụ</label>
                <select
                  value={editing.kind || 'boosting'}
                  onChange={(e) => setEditing({ ...editing, kind: e.target.value as 'boosting' | 'topup' | 'key' })}
                  className="w-full h-11 px-3 rounded-lg bg-[#0B0F19] border border-white/15 text-sm text-white"
                >
                  <option value="boosting">Cày Thuê</option>
                  <option value="topup">Nạp Game</option>
                  <option value="key">Kho Key 0 Giây</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">Tựa Game</label>
                <input
                  type="text"
                  required
                  value={editing.game || ''}
                  onChange={(e) => setEditing({ ...editing, game: e.target.value })}
                  className="w-full h-11 px-3 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">Phân khu (Zone)</label>
                <input
                  type="text"
                  required
                  value={editing.zone || ''}
                  onChange={(e) => setEditing({ ...editing, zone: e.target.value })}
                  className="w-full h-11 px-3 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-300 mb-1">Tên gói dịch vụ *</label>
              <input
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full h-11 px-3 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-300 mb-1">Mô tả ngắn</label>
              <input
                type="text"
                value={editing.subtitle || ''}
                onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                className="w-full h-11 px-3 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1">Giá bán (VNĐ)</label>
                <input
                  type="number"
                  required
                  value={editing.price || 0}
                  onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                  className="w-full h-11 px-3 rounded-lg bg-white/[0.05] border border-white/15 font-mono text-sm text-[#FFE7A8]"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">Thời gian dự kiến</label>
                <input
                  type="text"
                  value={editing.estimatedTime || ''}
                  onChange={(e) => setEditing({ ...editing, estimatedTime: e.target.value })}
                  className="w-full h-11 px-3 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-1">
              <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.requiresPassword)}
                  onChange={(e) => setEditing({ ...editing, requiresPassword: e.target.checked })}
                  className="w-4 h-4 accent-[#E5B84B]"
                />
                <span>Yêu cầu nhập Mật khẩu</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.requiresServer)}
                  onChange={(e) => setEditing({ ...editing, requiresServer: e.target.checked })}
                  className="w-4 h-4 accent-[#E5B84B]"
                />
                <span>Chọn Server</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.active !== false}
                  onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                  className="w-4 h-4 accent-[#E5B84B]"
                />
                <span>Đang hoạt động</span>
              </label>
            </div>

            {editing.kind === 'key' && (
              <div>
                <label className="block text-sm font-semibold text-[#FFE7A8] mb-1.5">
                  Kho Mã Key / Code (Mỗi dòng 1 mã — Tự động trừ kho khi khách mua)
                </label>
                <textarea
                  rows={5}
                  value={keyStockText}
                  onChange={(e) => setKeyStockText(e.target.value)}
                  placeholder="RIOT-VP2050-XXXX-YYYY..."
                  className="w-full p-3.5 rounded-lg bg-black/40 border border-[#E5B84B]/35 font-mono text-sm text-white"
                />
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="px-5 py-2.5 rounded-xl border border-white/15 text-sm text-slate-300 cursor-pointer">
                Hủy
              </button>
              <button type="submit" disabled={busy} className="px-7 py-2.5 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer">
                {busy ? 'Đang lưu...' : 'Lưu Dịch Vụ'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ================= 4. ORDERS MANAGER ================= */
export function AdminOrdersPage({
  state,
  onReload,
}: {
  state: AdminStatePayload;
  onReload: () => Promise<void>;
}) {
  const { notify } = useStore();
  const [drafts, setDrafts] = useState<Record<string, { status: ServiceOrderStatus; progress: number; note: string }>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const getDraft = (id: string, fallbackStatus: ServiceOrderStatus, fallbackProgress: number, fallbackNote: string) =>
    drafts[id] || { status: fallbackStatus, progress: fallbackProgress, note: fallbackNote };

  const handleUpdate = async (id: string) => {
    const ord = state.orders.find((o) => o.id === id);
    if (!ord) return;
    const d = getDraft(id, ord.status, ord.progress, ord.boosterNote || '');
    setBusyId(id);
    try {
      await apiRequest(`/api/admin/orders/${id}`, {
        method: 'PUT',
        body: { status: d.status, progress: d.progress, boosterNote: d.note },
      });
      await onReload();
      notify('success', `Đã cập nhật đơn ${ord.orderCode}`);
    } catch (err) {
      notify('error', 'Lỗi cập nhật đơn', (err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-white">Quản Lý Đơn Cày Thuê & Nạp Game ({state.orders.length})</h2>
        <p className="text-sm text-slate-400 mt-1">Xem toàn bộ thông tin khách điền, cập nhật tiến độ %, gửi ghi chú hoặc hủy hoàn tiền tự động.</p>
      </div>

      <div className="space-y-4">
        {state.orders.map((ord) => {
          const d = getDraft(ord.id, ord.status, ord.progress, ord.boosterNote || '');
          return (
            <div key={ord.id} className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="font-mono text-sm font-bold text-[#FFE7A8]">
                    {ord.orderCode} · Khách: {ord.username} · {timeAgoVi(ord.createdAt)}
                  </div>
                  <h3 className="font-display font-bold text-lg text-white mt-0.5">{ord.serviceTitle}</h3>
                </div>
                <div className="font-mono text-xl font-bold text-emerald-400">{formatVnd(ord.pricePaid)}</div>
              </div>

              {/* Customer Submitted Form Data with 1-tap Copy */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl bg-black/35 border border-white/8 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-400">TK / UID</div>
                    <div className="font-mono font-semibold text-white">{ord.formData.accountOrUid}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await copyToClipboard(ord.formData.accountOrUid);
                      notify('success', 'Đã copy TK/UID');
                    }}
                    className="p-2 rounded bg-white/10 text-white cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
                {ord.formData.password && (
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs text-slate-400">Mật khẩu</div>
                      <div className="font-mono font-semibold text-[#FFE7A8]">{ord.formData.password}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyToClipboard(ord.formData.password || '');
                        notify('success', 'Đã copy mật khẩu');
                      }}
                      className="p-2 rounded bg-white/10 text-white cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <div>
                  <div className="text-xs text-slate-400">Server / Cổng / 2FA</div>
                  <div className="text-white">
                    {ord.formData.server || '—'} · {ord.formData.loginPortal || '—'} {ord.formData.twoFactorCode ? `· 2FA: ${ord.formData.twoFactorCode}` : ''}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Zalo / Ghi chú</div>
                  <div className="text-white">{ord.formData.contactZalo}</div>
                  {ord.formData.note && <div className="text-xs text-amber-300 mt-0.5">{ord.formData.note}</div>}
                </div>
              </div>

              {/* Admin Controls */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                <div className="lg:col-span-3">
                  <label className="block text-xs text-slate-400 mb-1">Trạng thái đơn</label>
                  <select
                    value={d.status}
                    onChange={(e) =>
                      setDrafts({ ...drafts, [ord.id]: { ...d, status: e.target.value as ServiceOrderStatus } })
                    }
                    className="w-full h-11 px-3 rounded-lg bg-[#0B0F19] border border-white/15 text-sm text-white"
                  >
                    <option value="pending">Chờ xử lý</option>
                    <option value="processing">Đang thực hiện</option>
                    <option value="completed">Hoàn thành (100%)</option>
                    <option value="cancelled">Hủy & Tự động hoàn tiền</option>
                  </select>
                </div>

                <div className="lg:col-span-3">
                  <label className="block text-xs text-slate-400 mb-1">Tiến độ: <strong className="font-mono text-[#FFE7A8]">{d.progress}%</strong></label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={d.progress}
                    onChange={(e) => setDrafts({ ...drafts, [ord.id]: { ...d, progress: Number(e.target.value) } })}
                    className="w-full accent-[#E5B84B] h-11 cursor-pointer"
                  />
                </div>

                <div className="lg:col-span-4">
                  <label className="block text-xs text-slate-400 mb-1">Ghi chú thông báo gửi khách</label>
                  <input
                    type="text"
                    value={d.note}
                    onChange={(e) => setDrafts({ ...drafts, [ord.id]: { ...d, note: e.target.value } })}
                    placeholder="VD: Đã đánh lên Cao Thủ 10 sao..."
                    className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/15 text-sm text-white"
                  />
                </div>

                <div className="lg:col-span-2">
                  <button
                    type="button"
                    disabled={busyId === ord.id}
                    onClick={() => handleUpdate(ord.id)}
                    className="w-full h-11 rounded-lg bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
                  >
                    {busyId === ord.id ? 'Đang lưu...' : 'Cập Nhật'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ================= 5. DEPOSITS & TELCO RATES MANAGER ================= */
export function AdminDepositsPage({
  state,
  onReload,
}: {
  state: AdminStatePayload;
  onReload: () => Promise<void>;
}) {
  const { notify } = useStore();
  const [rates, setRates] = useState<TelcoRate[]>(state.telcoRates);
  const [savingRates, setSavingRates] = useState(false);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});

  const approve = async (id: string) => {
    try {
      await apiRequest(`/api/admin/deposits/${id}/approve`, { method: 'POST' });
      await onReload();
      notify('success', 'Đã duyệt giao dịch & tự động cộng tiền ví, Top Nạp, VIP và hoa hồng Affiliate!');
    } catch (err) {
      notify('error', 'Không thể duyệt', (err as Error).message);
    }
  };

  const reject = async (id: string) => {
    try {
      await apiRequest(`/api/admin/deposits/${id}/reject`, {
        method: 'POST',
        body: { reason: rejectReasons[id] || 'Thẻ sai hoặc không khớp giao dịch ngân hàng' },
      });
      await onReload();
      notify('info', 'Đã từ chối giao dịch nạp tiền');
    } catch (err) {
      notify('error', 'Lỗi từ chối', (err as Error).message);
    }
  };

  const saveTelcoRates = async () => {
    setSavingRates(true);
    try {
      await apiRequest('/api/admin/telco-rates', { method: 'PUT', body: { telcoRates: rates } });
      await onReload();
      notify('success', 'Đã lưu bảng chiết khấu 8 nhà mạng thẻ cào!');
    } catch (err) {
      notify('error', 'Lỗi lưu chiết khấu', (err as Error).message);
    } finally {
      setSavingRates(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Pending & Recent Deposits */}
      <div className="space-y-4">
        <h2 className="font-display font-bold text-2xl text-white">Danh Sách Lệnh Nạp Thẻ & Chuyển Khoản Bank</h2>
        <div className="rounded-2xl bg-[#111622] border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-400 uppercase bg-white/[0.03] border-b border-white/10">
                <tr>
                  <th className="py-4 px-5">Thành Viên</th>
                  <th className="py-4 px-4">Phương Thức & Chi Tiết</th>
                  <th className="py-4 px-4 text-right">Mệnh Giá / Thực Nhận</th>
                  <th className="py-4 px-4">Trạng Thái</th>
                  <th className="py-4 px-5 text-right">Duyệt / Từ Chối</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {state.deposits.map((d) => (
                  <tr key={d.id} className="hover:bg-white/[0.02]">
                    <td className="py-4 px-5">
                      <div className="font-bold text-white">{d.username}</div>
                      <div className="text-xs text-slate-400">{timeAgoVi(d.createdAt)}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-[#FFE7A8]">
                        {d.method === 'bank' ? 'Bank VietQR' : 'Thẻ Cào'} · {d.provider}
                      </div>
                      <div className="font-mono text-xs text-slate-300 mt-0.5">
                        {d.method === 'bank' ? `ND: ${d.transferContent}` : `Seri: ${d.serial} · Mã: ${d.pinMasked}`}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right font-mono tabular-nums">
                      <div className="text-slate-300">{formatVnd(d.amount)}</div>
                      <div className="text-base font-bold text-emerald-400">+{formatVnd(d.receivedAmount)}</div>
                    </td>
                    <td className="py-4 px-4">
                      {d.status === 'approved' ? (
                        <span className="text-emerald-400 font-semibold">Đã duyệt</span>
                      ) : d.status === 'rejected' ? (
                        <span className="text-rose-400 font-semibold">Từ chối ({d.rejectReason})</span>
                      ) : (
                        <span className="text-amber-400 font-semibold">Chờ duyệt</span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right">
                      {d.status === 'pending' && (
                        <div className="flex flex-col sm:flex-row items-end sm:items-center justify-end gap-2">
                          <input
                            type="text"
                            placeholder="Lý do từ chối..."
                            value={rejectReasons[d.id] || ''}
                            onChange={(e) => setRejectReasons({ ...rejectReasons, [d.id]: e.target.value })}
                            className="h-9 px-2.5 rounded-lg bg-white/[0.05] border border-white/12 text-xs text-white w-36"
                          />
                          <button
                            type="button"
                            onClick={() => approve(d.id)}
                            className="px-3.5 py-2 rounded-lg bg-emerald-500 text-[#090B10] font-bold text-xs flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-4 h-4" /> Duyệt Cộng Tiền
                          </button>
                          <button
                            type="button"
                            onClick={() => reject(d.id)}
                            className="px-3 py-2 rounded-lg bg-rose-500/20 text-rose-300 font-bold text-xs cursor-pointer"
                          >
                            Từ Chối
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Telco Discount Rates Config */}
      <div className="rounded-2xl bg-[#111622] border border-white/10 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-xl text-white">Cài Đặt Chiết Khấu (%) Cho 8 Nhà Mạng Thẻ Cào</h3>
            <p className="text-sm text-slate-400">Thay đổi áp dụng tức thì lên trang Nạp Tiền của khách hàng.</p>
          </div>
          <button
            type="button"
            disabled={savingRates}
            onClick={saveTelcoRates}
            className="px-6 py-2.5 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
          >
            {savingRates ? 'Đang lưu...' : 'Lưu Bảng Chiết Khấu'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {rates.map((r, idx) => (
            <div key={r.telco} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-base text-white">{r.telco}</span>
                <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={r.active}
                    onChange={(e) => {
                      const next = [...rates];
                      next[idx] = { ...r, active: e.target.checked };
                      setRates(next);
                    }}
                    className="accent-[#E5B84B]"
                  />
                  <span>Bật</span>
                </label>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Chiết khấu (%)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={r.discountPercent}
                  onChange={(e) => {
                    const next = [...rates];
                    next[idx] = { ...r, discountPercent: Number(e.target.value) };
                    setRates(next);
                  }}
                  className="w-full h-10 px-3 rounded-lg bg-black/40 border border-white/15 font-mono text-base font-bold text-[#FFE7A8]"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

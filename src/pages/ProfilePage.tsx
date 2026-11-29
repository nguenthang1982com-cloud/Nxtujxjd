import React, { useEffect, useState } from 'react';
import {
  Copy,
  Crown,
  Gift,
  History,
  KeyRound,
  Lock,
  ShieldAlert,
  ShoppingBag,
  Star,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest, copyToClipboard, formatVnd, timeAgoVi } from '../lib/api';
import { VIP_TIERS, type ServiceOrder } from '../types';

type ProfileTab = 'info' | 'purchased' | 'orders' | 'ledger' | 'vouchers';

export function ProfilePage() {
  const { data, route, navigate, notify, refresh } = useStore();
  const [tab, setTab] = useState<ProfileTab>('info');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  // Review Modal state
  const [reviewOrder, setReviewOrder] = useState<ServiceOrder | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  useEffect(() => {
    const idx = route.indexOf('?');
    if (idx !== -1) {
      const t = new URLSearchParams(route.slice(idx + 1)).get('tab') as ProfileTab | null;
      if (t && ['info', 'purchased', 'orders', 'ledger', 'vouchers'].includes(t)) {
        setTab(t);
      }
    }
  }, [route]);

  if (!data) return null;
  const user = data.user;

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-white">Vui lòng đăng nhập</h1>
        <p className="text-sm text-slate-400">Đăng nhập để xem hồ sơ VIP, tài khoản đã mua và lịch sử đơn dịch vụ.</p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="px-6 py-2.5 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer"
        >
          Đến Trang Đăng Nhập
        </button>
      </div>
    );
  }

  const currentVip = VIP_TIERS.find((t) => t.level === user.vipLevel) || VIP_TIERS[0];
  const nextVip = VIP_TIERS.find((t) => t.level === user.vipLevel + 1);
  const vipProgress = nextVip
    ? Math.min(
        100,
        Math.max(
          5,
          Math.round(((user.totalDeposited - currentVip.minDeposit) / (nextVip.minDeposit - currentVip.minDeposit)) * 100)
        )
      )
    : 100;

  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      notify('success', 'Đổi mật khẩu thành công!');
    } catch (err) {
      notify('error', 'Đổi mật khẩu thất bại', (err as Error).message);
    } finally {
      setPwBusy(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrder) return;
    setReviewBusy(true);
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: {
          orderId: reviewOrder.id,
          itemLabel: reviewOrder.serviceTitle,
          rating,
          comment,
        },
      });
      setReviewOrder(null);
      setComment('');
      await refresh();
      notify('success', 'Cảm ơn đánh giá của bạn!', 'Đánh giá đã được xác thực và hiển thị trên trang chủ.');
    } catch (err) {
      notify('error', 'Không thể gửi đánh giá', (err as Error).message);
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 lg:px-6 space-y-7 pb-12">
      {/* VIP Progress Banner */}
      <div className="rounded-2xl glass-panel border border-[#E5B84B]/25 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#F3CF6E] to-[#B88628] text-[#090B10] font-display font-extrabold text-2xl flex items-center justify-center shrink-0">
            {user.avatar}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display font-bold text-2xl text-white">{user.username}</h1>
              <span className="text-xs font-semibold text-[#FFE7A8] flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" />
                <span>{currentVip.name}</span>
              </span>
            </div>
            <div className="text-xs sm:text-sm text-slate-400 mt-1">
              Chiết khấu tự động toàn shop: <strong className="text-emerald-400">{currentVip.discountPercent}%</strong> · Xu thưởng:{' '}
              <strong className="font-mono text-white">{user.coins.toLocaleString('vi-VN')}</strong> · Lượt quay free:{' '}
              <strong className="font-mono text-[#FFE7A8]">{user.freeSpins}</strong>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-[380px] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">
              Tổng nạp tích lũy: <strong className="font-mono text-white">{formatVnd(user.totalDeposited)}</strong>
            </span>
            <span className="text-[#E5B84B] font-semibold">
              {nextVip ? `Mốc ${nextVip.name}: ${formatVnd(nextVip.minDeposit)}` : 'Đạt cấp VIP tối đa'}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#D4A138] to-[#FFE7A8]"
              style={{ width: `${vipProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'info', label: 'Hồ sơ & Mật khẩu', icon: User },
          { id: 'purchased', label: `Acc Đã Mua (${(data.myPurchasedAccounts || []).length})`, icon: KeyRound },
          { id: 'orders', label: `Đơn Dịch Vụ (${(data.myOrders || []).length})`, icon: ShoppingBag },
          { id: 'ledger', label: 'Biến Động Số Dư', icon: History },
          { id: 'vouchers', label: `Kho Voucher (${user.savedVouchers.length})`, icon: Gift },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as ProfileTab)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-[#E5B84B] text-[#090B10]'
                  : 'glass-panel border border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: INFO & PASSWORD */}
      {tab === 'info' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl glass-panel border border-white/10 p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-white">Thông Tin Tài Khoản</h2>
            <div className="divide-y divide-white/8 text-sm">
              {[
                { k: 'Tên đăng nhập', v: user.username },
                { k: 'Email', v: user.email },
                { k: 'Số điện thoại', v: user.phone || 'Chưa cập nhật' },
                { k: 'Số dư ví khả dụng', v: formatVnd(user.balance) },
                { k: 'Hạng VIP hiện tại', v: `${currentVip.name} (Giảm ${currentVip.discountPercent}%)` },
              ].map((row) => (
                <div key={row.k} className="py-3 flex items-center justify-between gap-2">
                  <span className="text-slate-400">{row.k}</span>
                  <span className="font-semibold text-white">{row.v}</span>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleChangePw} className="rounded-2xl glass-panel border border-white/10 p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#E5B84B]" />
              <span>Đổi Mật Khẩu Bảo Mật</span>
            </h2>
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">Mật khẩu hiện tại</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">Mật khẩu mới (tối thiểu 6 ký tự)</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              disabled={pwBusy}
              className="btn-shimmer px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {pwBusy ? 'Đang cập nhật...' : 'Cập Nhật Mật Khẩu'}
            </button>
          </form>
        </div>
      )}

      {/* TAB: PURCHASED ACCOUNTS */}
      {tab === 'purchased' && (
        <div className="space-y-4">
          {(data.myPurchasedAccounts || []).length === 0 ? (
            <div className="rounded-2xl glass-panel border border-white/10 py-14 text-center space-y-3">
              <p className="text-base font-semibold text-white">Bạn chưa mua tài khoản game nào</p>
              <button
                type="button"
                onClick={() => navigate('/accounts')}
                className="px-5 py-2.5 rounded-lg bg-[#E5B84B] text-[#090B10] font-semibold text-sm cursor-pointer"
              >
                Khám Phá Kho Acc VIP
              </button>
            </div>
          ) : (
            (data.myPurchasedAccounts || []).map((p) => (
              <div key={p.id} className="rounded-2xl glass-panel border border-white/10 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs text-[#E5B84B]">
                      {p.code} · {p.game} · {timeAgoVi(p.purchasedAt)}
                    </div>
                    <h3 className="font-display font-bold text-lg text-white mt-0.5">{p.title}</h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono tabular-nums font-bold text-[#FFE7A8]">{formatVnd(p.pricePaid)}</span>
                    <button
                      type="button"
                      onClick={() => navigate(`/support?ref=${encodeURIComponent(p.code)}`)}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/12 text-xs text-slate-200 hover:text-[#FFE7A8] flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Gửi Bảo Hành</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-black/35 border border-white/8 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-slate-400">Tài khoản</div>
                      <div className="font-mono text-sm text-white">{p.credentials.loginUser}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyToClipboard(p.credentials.loginUser);
                        notify('success', 'Đã copy tài khoản');
                      }}
                      className="px-2.5 py-1 rounded bg-white/10 text-xs text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </button>
                  </div>
                  <div className="p-3 rounded-xl bg-black/35 border border-white/8 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-slate-400">Mật khẩu</div>
                      <div className="font-mono text-sm text-[#FFE7A8]">{p.credentials.loginPass}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyToClipboard(p.credentials.loginPass);
                        notify('success', 'Đã copy mật khẩu');
                      }}
                      className="px-2.5 py-1 rounded bg-white/10 text-xs text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </button>
                  </div>
                </div>
                {p.credentials.securityNote && (
                  <p className="text-xs text-slate-400">{p.credentials.securityNote}</p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: SERVICE ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {(data.myOrders || []).length === 0 ? (
            <div className="rounded-2xl glass-panel border border-white/10 py-14 text-center text-sm text-slate-400">
              Bạn chưa có đơn dịch vụ cày thuê / nạp game nào.
            </div>
          ) : (
            (data.myOrders || []).map((ord) => (
              <div key={ord.id} className="rounded-2xl glass-panel border border-white/10 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs text-[#E5B84B]">
                      {ord.orderCode} · {ord.game} · {timeAgoVi(ord.createdAt)}
                    </div>
                    <h3 className="font-display font-bold text-base sm:text-lg text-white mt-0.5">{ord.serviceTitle}</h3>
                  </div>
                  <div className="text-right">
                    <div className="font-mono tabular-nums font-bold text-[#FFE7A8]">{formatVnd(ord.pricePaid)}</div>
                    <div className="text-xs mt-0.5">
                      {ord.status === 'completed' ? (
                        <span className="text-emerald-400 font-semibold">Hoàn thành</span>
                      ) : ord.status === 'processing' ? (
                        <span className="text-sky-400 font-semibold">Đang thực hiện</span>
                      ) : ord.status === 'cancelled' ? (
                        <span className="text-rose-400 font-semibold">Đã hủy & Hoàn tiền</span>
                      ) : (
                        <span className="text-amber-400 font-semibold">Chờ xử lý</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Tiến độ thực hiện</span>
                    <span className="font-mono font-bold text-[#E5B84B]">{ord.progress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D4A138] to-emerald-400 transition-all duration-500"
                      style={{ width: `${ord.progress}%` }}
                    />
                  </div>
                </div>

                {ord.deliveredKey && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[#FFE7A8]">{ord.deliveredKey}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyToClipboard(ord.deliveredKey!);
                        notify('success', 'Đã sao chép mã Key');
                      }}
                      className="px-3 py-1 rounded bg-emerald-500 text-[#090B10] font-bold text-xs cursor-pointer"
                    >
                      Copy Key
                    </button>
                  </div>
                )}

                {ord.boosterNote && (
                  <div className="text-xs text-slate-300 bg-white/[0.03] p-3 rounded-lg border border-white/8">
                    <strong className="text-[#FFE7A8]">Cập nhật từ đội ngũ:</strong> {ord.boosterNote}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate(`/support?ref=${encodeURIComponent(ord.orderCode)}`)}
                    className="px-3 py-1.5 rounded-lg border border-white/12 text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    Hỗ trợ đơn này
                  </button>
                  {ord.status === 'completed' && !ord.reviewed && (
                    <button
                      type="button"
                      onClick={() => setReviewOrder(ord)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#E5B84B] text-[#090B10] font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>Đánh Giá 5 Sao</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: BALANCE LEDGER */}
      {tab === 'ledger' && (
        <div className="rounded-2xl glass-panel border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-400 border-b border-white/8 bg-white/[0.02]">
                <tr>
                  <th className="py-3.5 px-4">Nội dung giao dịch</th>
                  <th className="py-3.5 px-4 text-right">Biến động</th>
                  <th className="py-3.5 px-4 text-right">Số dư sau</th>
                  <th className="py-3.5 px-4 text-right">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {(data.myBalanceLogs || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-xs text-slate-400">
                      Chưa có phát sinh biến động số dư.
                    </td>
                  </tr>
                ) : (
                  (data.myBalanceLogs || []).map((log) => (
                    <tr key={log.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4 text-slate-200">{log.reason}</td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono tabular-nums font-bold ${
                          log.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {log.delta >= 0 ? '+' : ''}
                        {formatVnd(log.delta)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white">
                        {formatVnd(log.balanceAfter)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs text-slate-400">{timeAgoVi(log.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: MY VOUCHERS */}
      {tab === 'vouchers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {user.savedVouchers.length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3 rounded-2xl glass-panel p-10 text-center space-y-3">
              <p className="text-sm text-slate-400">Kho Voucher của bạn đang trống.</p>
              <button
                type="button"
                onClick={() => navigate('/vouchers')}
                className="px-5 py-2 rounded-lg bg-[#E5B84B] text-[#090B10] font-semibold text-sm cursor-pointer"
              >
                Đi Săn Voucher Ngay
              </button>
            </div>
          ) : (
            user.savedVouchers.map((code) => {
              const info = (data.vouchers || []).find((v) => v.code === code);
              return (
                <div key={code} className="rounded-xl glass-panel border border-[#E5B84B]/30 p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="font-mono text-lg font-bold text-[#FFE7A8]">{code}</div>
                    <div className="text-sm font-semibold text-white mt-1">{info?.title || 'Mã giảm giá ưu đãi'}</div>
                    <p className="text-xs text-slate-400 mt-1">{info?.description || 'Áp dụng khi thanh toán Acc hoặc Dịch vụ.'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await copyToClipboard(code);
                      notify('success', `Đã sao chép mã ${code}`);
                    }}
                    className="w-full py-2 rounded-lg bg-white/[0.07] hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                  >
                    Sao Chép Mã
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Review Modal */}
      {reviewOrder && (
        <div className="fixed inset-0 z-[85] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReview}
            className="w-full max-w-md rounded-2xl glass-panel border border-[#E5B84B]/35 p-6 space-y-4 relative"
          >
            <button
              type="button"
              onClick={() => setReviewOrder(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-xl text-white">Đánh Giá Dịch Vụ</h3>
            <p className="text-xs text-slate-400">{reviewOrder.serviceTitle}</p>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="p-1 cursor-pointer"
                >
                  <Star className={`w-7 h-7 ${n <= rating ? 'text-[#E5B84B] fill-[#E5B84B]' : 'text-slate-600'}`} />
                </button>
              ))}
            </div>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Chia sẻ trải nghiệm thực tế của bạn..."
              className="w-full p-3 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white"
            />
            <button
              type="submit"
              disabled={reviewBusy}
              className="w-full py-3 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {reviewBusy ? 'Đang gửi...' : 'Gửi Đánh Giá Xác Thực'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

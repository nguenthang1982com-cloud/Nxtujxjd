import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Expand,
  Heart,
  KeyRound,
  ShieldCheck,
  Tag,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest, calcDiscountPct, copyToClipboard, formatVnd } from '../lib/api';
import { VIP_TIERS, type PurchasedAccount } from '../types';

export function AccountDetailPage({ accountId }: { accountId: string }) {
  const { data, navigate, wishlist, toggleWishlist, markViewed, refresh, notify } = useStore();
  const [activeImg, setActiveImg] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [voucherCode, setVoucherCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [delivered, setDelivered] = useState<PurchasedAccount | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const account = useMemo(
    () => (data?.accounts || []).find((a) => a.id === accountId),
    [data?.accounts, accountId]
  );

  useEffect(() => {
    if (account?.id) {
      markViewed(account.id);
      setActiveImg(0);
    }
  }, [account?.id, markViewed]);

  if (!data) return null;

  if (!account) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-white">Không tìm thấy tài khoản</h1>
        <p className="text-sm text-slate-400">Mã tài khoản này có thể đã bị gỡ hoặc không còn tồn tại.</p>
        <button
          type="button"
          onClick={() => navigate('/accounts')}
          className="px-5 py-2.5 rounded-lg bg-[#E5B84B] text-[#090B10] font-semibold text-sm cursor-pointer"
        >
          Quay lại kho Acc
        </button>
      </div>
    );
  }

  const user = data.user;
  const images = account.images.length > 0 ? account.images : ['/src/assets/images/card_moba_vip_1795944417147.jpg'];
  const isWished = wishlist.includes(account.id);
  const discountPct = calcDiscountPct(account.originalPrice, account.price);

  const vipPct = user ? VIP_TIERS.find((t) => t.level === user.vipLevel)?.discountPercent || 0 : 0;
  const vipDiscount = Math.floor((account.price * vipPct) / 100);

  const matchedVoucher = (data.vouchers || []).find(
    (v) => v.code.toUpperCase() === voucherCode.trim().toUpperCase() && account.price >= v.minOrder
  );
  const voucherDiscount = matchedVoucher
    ? matchedVoucher.discountType === 'percent'
      ? Math.floor((account.price * matchedVoucher.value) / 100)
      : Math.min(matchedVoucher.value, account.price)
    : 0;
  const finalPrice = Math.max(0, account.price - vipDiscount - voucherDiscount);

  const handleCopy = async (label: string, text: string) => {
    await copyToClipboard(text);
    setCopiedField(label);
    notify('success', `Đã sao chép ${label}`);
    window.setTimeout(() => setCopiedField(null), 1800);
  };

  const handleConfirmPurchase = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ purchased: PurchasedAccount; balance: number }>(
        `/api/accounts/${account.id}/buy`,
        {
          method: 'POST',
          idempotent: true,
          body: { voucherCode: voucherCode.trim() || undefined },
        }
      );
      setDelivered(res.purchased);
      setConfirmOpen(false);
      await refresh();
      notify('success', `Mua thành công ${res.purchased.code}!`, 'Thông tin đăng nhập đã được bàn giao ngay bên dưới.');
    } catch (err) {
      notify('error', 'Thanh toán thất bại', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-6 space-y-8 pb-12">
      <button
        type="button"
        onClick={() => navigate('/accounts')}
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại kho tài khoản</span>
      </button>

      {/* Instant Delivered Credentials Vault (after purchase) */}
      {delivered && (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/35 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg text-white">
                  Bàn Giao Tài Khoản Thành Công · {delivered.code}
                </h2>
                <p className="text-xs text-emerald-300">
                  Thông tin đã được lưu vĩnh viễn tại mục Hồ Sơ → Acc Đã Mua.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/profile?tab=purchased')}
              className="px-4 py-2 rounded-lg bg-emerald-500 text-[#090B10] text-xs font-bold cursor-pointer"
            >
              Mở Kho Acc Đã Mua
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#090B10]/70 border border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] text-slate-400">Tài khoản đăng nhập</div>
                <div className="font-mono text-sm font-semibold text-white mt-0.5">{delivered.credentials.loginUser}</div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('Tài khoản', delivered.credentials.loginUser)}
                className="px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-xs text-white flex items-center gap-1.5 cursor-pointer"
              >
                {copiedField === 'Tài khoản' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy</span>
              </button>
            </div>
            <div className="p-3.5 rounded-xl bg-[#090B10]/70 border border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] text-slate-400">Mật khẩu</div>
                <div className="font-mono text-sm font-semibold text-[#FFE7A8] mt-0.5">{delivered.credentials.loginPass}</div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('Mật khẩu', delivered.credentials.loginPass)}
                className="px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-xs text-white flex items-center gap-1.5 cursor-pointer"
              >
                {copiedField === 'Mật khẩu' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy</span>
              </button>
            </div>
          </div>

          {delivered.credentials.securityNote && (
            <div className="text-xs text-slate-300 bg-black/30 rounded-lg p-3 border border-white/8">
              <strong className="text-[#FFE7A8]">Lưu ý bảo mật:</strong> {delivered.credentials.securityNote}
            </div>
          )}
        </div>
      )}

      {/* Main 2-column PDP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: High-res Gallery + Thumbnails */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#111622] border border-white/10 group">
            <img
              src={images[activeImg]}
              alt={account.title}
              referrerPolicy="no-referrer"
              onClick={() => setLightboxOpen(true)}
              className="w-full h-full object-cover cursor-zoom-in"
            />
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute bottom-3.5 right-3.5 px-3 py-1.5 rounded-lg glass-panel text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Expand className="w-3.5 h-3.5" />
              <span>Phóng to ({activeImg + 1}/{images.length})</span>
            </button>
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveImg((p) => (p - 1 + images.length) % images.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full glass-panel flex items-center justify-center text-white cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImg((p) => (p + 1) % images.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full glass-panel flex items-center justify-center text-white cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {images.map((src, idx) => (
              <button
                key={`${src}_${idx}`}
                type="button"
                onClick={() => setActiveImg(idx)}
                className={`w-28 aspect-[4/3] shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                  idx === activeImg ? 'border-[#E5B84B]' : 'border-white/10 opacity-65 hover:opacity-100'
                }`}
              >
                <img src={src} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>

          {/* Detailed Specs Table */}
          <div className="rounded-2xl glass-panel border border-white/10 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/8">
              <h2 className="font-display font-bold text-lg text-white">Thông Số Chi Tiết Tài Khoản</h2>
            </div>
            <div className="divide-y divide-white/6">
              {Object.entries(account.specs).map(([k, v]) => (
                <div key={k} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm">
                  <span className="text-slate-400">{k}</span>
                  <span className="font-medium text-white sm:text-right">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Contiguous Zero-Form Purchase Module */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl glass-panel border border-white/12 p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono font-bold text-[#FFE7A8]">{account.code} · {account.game}</span>
            <button
              type="button"
              onClick={() => toggleWishlist(account.id)}
              className={`flex items-center gap-1.5 font-medium cursor-pointer ${
                isWished ? 'text-rose-400' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${isWished ? 'fill-rose-400' : ''}`} />
              <span>{isWished ? 'Đã yêu thích' : 'Lưu yêu thích'}</span>
            </button>
          </div>

          <h1 className="font-display font-bold text-2xl text-white leading-snug">{account.title}</h1>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
            <span>Rank: <strong className="text-white">{account.rank}</strong></span>
            <span>·</span>
            <span className="text-emerald-400 font-medium">{account.warrantyText}</span>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.04] border border-white/8 space-y-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                {account.originalPrice > account.price && (
                  <div className="font-mono tabular-nums text-sm text-slate-500 line-through">
                    {formatVnd(account.originalPrice)}
                  </div>
                )}
                <div className="font-mono tabular-nums text-3xl font-bold text-[#E5B84B]">
                  {formatVnd(account.price)}
                </div>
              </div>
              {discountPct > 0 && (
                <span className="font-mono text-sm font-bold text-rose-400">Tiết kiệm {discountPct}%</span>
              )}
            </div>
            {user && vipPct > 0 && (
              <div className="text-xs text-emerald-400">
                Hạng VIP {user.vipLevel} của bạn được tự động giảm thêm {vipPct}% (-{formatVnd(vipDiscount)})
              </div>
            )}
          </div>

          {/* Direct Purchase CTA (ZERO FORM!) */}
          {account.status === 'available' ? (
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  notify('info', 'Vui lòng đăng nhập', 'Đăng nhập tài khoản để mua Acc tự động 0 giây.');
                  navigate('/login');
                  return;
                }
                setConfirmOpen(true);
              }}
              className="btn-shimmer w-full py-3.5 rounded-xl bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-bold text-base shadow-lg shadow-[#E5B84B]/20 cursor-pointer"
            >
              MUA NGAY · NHẬN ACC TRONG 0 GIÂY
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="w-full py-3.5 rounded-xl bg-white/10 text-slate-400 font-bold text-base cursor-not-allowed"
            >
              TÀI KHOẢN ĐÃ ĐƯỢC BÁN
            </button>
          )}

          <div className="space-y-2.5 pt-2 text-xs text-slate-300 border-t border-white/8">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#E5B84B] shrink-0" />
              <span>Không cần điền form — Trả Tài khoản + Mật khẩu ngay sau khi xác nhận</span>
            </div>
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#E5B84B] shrink-0" />
              <span>Lưu trữ bảo mật vĩnh viễn trong lịch sử Acc Đã Mua của bạn</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Confirm Purchase Modal (Balance + VIP + Voucher) */}
      {confirmOpen && user && (
        <div className="fixed inset-0 z-[85] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl glass-panel border border-[#E5B84B]/35 p-6 space-y-5 relative shadow-2xl">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="font-mono text-xs text-[#E5B84B]">{account.code}</div>
              <h3 className="font-display font-bold text-xl text-white mt-0.5">Xác Nhận Mua Tài Khoản</h3>
            </div>

            {/* Voucher selector */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#E5B84B]" />
                <span>Mã giảm giá (tùy chọn)</span>
              </label>
              <input
                type="text"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                placeholder="Nhập mã VD: KRONOS15"
                className="w-full h-10 px-3 rounded-lg bg-white/[0.05] border border-white/12 text-sm font-mono text-white focus:outline-none focus:border-[#E5B84B]"
              />
              {user.savedVouchers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {user.savedVouchers.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setVoucherCode(code)}
                      className={`px-2.5 py-1 rounded-md font-mono text-xs border cursor-pointer ${
                        voucherCode === code
                          ? 'bg-[#E5B84B]/20 border-[#E5B84B] text-[#FFE7A8]'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Breakdown */}
            <div className="rounded-xl bg-white/[0.04] border border-white/8 p-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Giá niêm yết</span>
                <span className="font-mono tabular-nums">{formatVnd(account.price)}</span>
              </div>
              {vipDiscount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Chiết khấu VIP {user.vipLevel} ({vipPct}%)</span>
                  <span className="font-mono tabular-nums">-{formatVnd(vipDiscount)}</span>
                </div>
              )}
              {voucherDiscount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Mã giảm giá ({matchedVoucher?.code})</span>
                  <span className="font-mono tabular-nums">-{formatVnd(voucherDiscount)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-white/10 flex justify-between font-bold text-white text-base">
                <span>Tổng thanh toán</span>
                <span className="font-mono tabular-nums text-[#E5B84B]">{formatVnd(finalPrice)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-400 pt-1">
                <span className="flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5" /> Số dư ví hiện tại
                </span>
                <span className={`font-mono tabular-nums font-semibold ${user.balance >= finalPrice ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatVnd(user.balance)}
                </span>
              </div>
            </div>

            {user.balance < finalPrice ? (
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  navigate('/topup');
                }}
                className="w-full py-3 rounded-xl bg-amber-500 text-[#090B10] font-bold text-sm cursor-pointer"
              >
                Số Dư Chưa Đủ · Nạp Thêm Tiền Ngay
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmPurchase}
                className="btn-shimmer w-full py-3 rounded-xl bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Đang bàn giao tài khoản...' : 'Xác Nhận Thanh Toán & Nhận Acc Ngay'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-[95] bg-black/95 flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setActiveImg((p) => (p - 1 + images.length) % images.length)}
                className="absolute left-5 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={() => setActiveImg((p) => (p + 1) % images.length)}
                className="absolute right-5 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}
          <img
            src={images[activeImg]}
            alt={account.title}
            referrerPolicy="no-referrer"
            className="max-h-[88vh] max-w-[92vw] object-contain rounded-xl"
          />
        </div>
      )}
    </div>
  );
}

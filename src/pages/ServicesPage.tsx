import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Tag,
  Wallet,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest, copyToClipboard, formatVnd } from '../lib/api';
import { VIP_TIERS, type ServiceOrder } from '../types';

export function ServicesPage({ mode }: { mode: 'boosting' | 'topup-game' }) {
  const { data, navigate, refresh, notify } = useStore();
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [gameFilter, setGameFilter] = useState('all');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [accountOrUid, setAccountOrUid] = useState('');
  const [password, setPassword] = useState('');
  const [server, setServer] = useState('');
  const [loginPortal, setLoginPortal] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [contactZalo, setContactZalo] = useState('');
  const [note, setNote] = useState('');
  const [voucherCode, setVoucherCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<ServiceOrder | null>(null);

  const services = useMemo(() => {
    const all = data?.services || [];
    if (mode === 'boosting') return all.filter((s) => s.kind === 'boosting');
    return all.filter((s) => s.kind === 'topup' || s.kind === 'key');
  }, [data?.services, mode]);

  const games = useMemo(() => Array.from(new Set(services.map((s) => s.game))), [services]);

  const visibleServices = useMemo(
    () => (gameFilter === 'all' ? services : services.filter((s) => s.game === gameFilter)),
    [services, gameFilter]
  );

  // Sync URL ?service=... or pick first available
  useEffect(() => {
    const hash = window.location.hash;
    const idx = hash.indexOf('?');
    const preselect = idx !== -1 ? new URLSearchParams(hash.slice(idx + 1)).get('service') : null;
    if (preselect && services.some((s) => s.id === preselect)) {
      setSelectedServiceId(preselect);
    } else if (visibleServices.length > 0 && !visibleServices.some((s) => s.id === selectedServiceId)) {
      setSelectedServiceId(visibleServices[0].id);
    }
  }, [services, visibleServices, selectedServiceId]);

  const activeService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || visibleServices[0] || null,
    [services, selectedServiceId, visibleServices]
  );

  // Reset adaptive defaults when service changes
  useEffect(() => {
    if (!activeService) return;
    setSelectedAddons([]);
    setServer(activeService.servers[0] || '');
    setLoginPortal(activeService.loginPortals[0] || '');
  }, [activeService?.id]);

  useEffect(() => {
    if (data?.user?.phone && !contactZalo) {
      setContactZalo(data.user.phone);
    }
  }, [data?.user?.phone]);

  if (!data) return null;

  const user = data.user;
  const addonsPrice = activeService
    ? activeService.addons
        .filter((a) => selectedAddons.includes(a.id))
        .reduce((sum, a) => sum + a.price, 0)
    : 0;
  const basePrice = (activeService?.price || 0) + addonsPrice;
  const vipPct = user ? VIP_TIERS.find((t) => t.level === user.vipLevel)?.discountPercent || 0 : 0;
  const vipDiscount = Math.floor((basePrice * vipPct) / 100);

  const matchedVoucher = (data.vouchers || []).find(
    (v) => v.code.toUpperCase() === voucherCode.trim().toUpperCase() && basePrice >= v.minOrder
  );
  const voucherDiscount = matchedVoucher
    ? matchedVoucher.discountType === 'percent'
      ? Math.floor((basePrice * matchedVoucher.value) / 100)
      : Math.min(matchedVoucher.value, basePrice)
    : 0;
  const finalTotal = Math.max(0, basePrice - vipDiscount - voucherDiscount);

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeService) return;
    if (!user) {
      notify('info', 'Vui lòng đăng nhập', 'Đăng nhập để đặt đơn và theo dõi tiến độ trực tiếp.');
      navigate('/login');
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: ServiceOrder; balance: number }>('/api/orders/service', {
        method: 'POST',
        idempotent: true,
        body: {
          serviceId: activeService.id,
          voucherCode: voucherCode.trim() || undefined,
          formData: {
            accountOrUid: activeService.kind === 'key' ? user.username : accountOrUid,
            password: activeService.requiresPassword ? password : undefined,
            server: activeService.requiresServer ? server : undefined,
            loginPortal: activeService.requiresLoginPortal ? loginPortal : undefined,
            twoFactorCode: twoFactorCode.trim() || undefined,
            contactZalo: activeService.kind === 'key' ? user.phone || 'Key 0s' : contactZalo,
            note: note.trim() || undefined,
            addons: selectedAddons,
          },
        },
      });
      setCompletedOrder(res.order);
      setAccountOrUid('');
      setPassword('');
      setTwoFactorCode('');
      setNote('');
      await refresh();
      notify(
        'success',
        res.order.deliveredKey ? `Xuất mã Key 0 giây thành công!` : `Đặt đơn ${res.order.orderCode} thành công!`,
        res.order.deliveredKey
          ? `Mã của bạn đã hiển thị bên dưới và lưu tại Đơn Dịch Vụ.`
          : 'Đội ngũ chuyên viên đang tiếp nhận và cập nhật tiến độ cho bạn.'
      );
    } catch (err) {
      notify('error', 'Không thể đặt đơn', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-6 space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#E5B84B]">
            {mode === 'boosting'
              ? 'Form thông minh tự động · Đánh tay 100% · Theo dõi tiến độ'
              : 'Nạp Game Chính Hãng & Kho Key Bản Quyền Xuất Tự Động 0 Giây'}
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mt-1">
            {mode === 'boosting' ? 'Dịch Vụ Cày Thuê Chuyên Nghiệp' : 'Nạp Game & Kho Key Tự Động'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setGameFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              gameFilter === 'all' ? 'bg-[#E5B84B] text-[#090B10]' : 'bg-white/[0.04] text-slate-300 hover:text-white'
            }`}
          >
            Tất cả game
          </button>
          {games.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGameFilter(g)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                gameFilter === g ? 'bg-[#E5B84B] text-[#090B10]' : 'bg-white/[0.04] text-slate-300 hover:text-white'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Instant Order / Key Receipt Banner */}
      {completedOrder && (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/35 p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-xs text-emerald-400">{completedOrder.orderCode}</div>
              <h2 className="font-display font-bold text-lg text-white">
                {completedOrder.deliveredKey
                  ? 'Nhận Mã Key Bản Quyền Thành Công (0 Giây)'
                  : 'Đã Tiếp Nhận Đơn Dịch Vụ Thành Công'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/profile?tab=orders')}
              className="px-4 py-2 rounded-lg bg-emerald-500 text-[#090B10] font-bold text-xs cursor-pointer"
            >
              Theo Dõi Tiến Độ Đơn
            </button>
          </div>
          {completedOrder.deliveredKey && (
            <div className="p-4 rounded-xl bg-[#090B10]/80 border border-emerald-400/30 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-400">Mã kích hoạt / Code bản quyền của bạn:</div>
                <div className="font-mono text-lg font-bold text-[#FFE7A8] mt-0.5">{completedOrder.deliveredKey}</div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await copyToClipboard(completedOrder.deliveredKey!);
                  notify('success', 'Đã sao chép mã Key!');
                }}
                className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Copy Mã Key</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2-Column Layout: Left = Packages + Adaptive Form, Right = Sticky Order Summary */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Step 1: Select Package */}
          <div className="rounded-2xl glass-panel border border-white/10 p-5 sm:p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-white">1. Chọn Gói Dịch Vụ</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {visibleServices.map((srv) => {
                const selected = activeService?.id === srv.id;
                const outOfStock = srv.kind === 'key' && (srv.keyStockCount ?? 0) === 0;
                return (
                  <button
                    key={srv.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => setSelectedServiceId(srv.id)}
                    className={`text-left p-4 rounded-xl border transition-all cursor-pointer disabled:opacity-45 ${
                      selected
                        ? 'bg-[#E5B84B]/12 border-[#E5B84B] shadow-lg shadow-[#E5B84B]/10'
                        : 'bg-white/[0.03] border-white/8 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#FFE7A8]">{srv.game}</span>
                      <span className="text-slate-400">
                        {srv.kind === 'key' ? `Kho: ${srv.keyStockCount ?? 0} mã` : srv.estimatedTime}
                      </span>
                    </div>
                    <div className="font-display font-semibold text-sm sm:text-[15px] text-white mt-1.5 leading-snug">
                      {srv.title}
                    </div>
                    <div className="mt-2.5 flex items-baseline gap-2">
                      <span className="font-mono tabular-nums font-bold text-base text-[#E5B84B]">
                        {formatVnd(srv.price)}
                      </span>
                      {srv.originalPrice && srv.originalPrice > srv.price && (
                        <span className="font-mono tabular-nums text-xs text-slate-500 line-through">
                          {formatVnd(srv.originalPrice)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Adaptive Smart Form */}
          {activeService && (
            <div className="rounded-2xl glass-panel border border-white/10 p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-lg text-white">
                  2. {activeService.kind === 'key' ? 'Giao Hàng Tự Động 0 Giây' : 'Thông Tin Triển Khai Đơn Hàng'}
                </h2>
                <span className="text-xs text-emerald-400 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Mã hóa bảo mật</span>
                </span>
              </div>

              {activeService.kind === 'key' ? (
                <div className="p-4 rounded-xl bg-[#E5B84B]/[0.07] border border-[#E5B84B]/25 text-sm text-slate-200 flex items-start gap-3">
                  <KeyRound className="w-5 h-5 text-[#E5B84B] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-white">Không cần nhập tài khoản hay mật khẩu</div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      Sau khi bấm Xác Nhận Đặt Đơn, hệ thống tự động lấy 1 mã Code bản quyền từ kho ({activeService.keyStockCount ?? 0} mã sẵn sàng) và hiển thị ngay trong 0 giây.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeService.requiresServer && activeService.servers.length > 0 && (
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Máy chủ (Server)</label>
                      <select
                        value={server}
                        onChange={(e) => setServer(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg bg-[#111622] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E5B84B]"
                      >
                        {activeService.servers.map((sv) => (
                          <option key={sv} value={sv}>
                            {sv}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {activeService.requiresLoginPortal && activeService.loginPortals.length > 0 && (
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Cổng đăng nhập</label>
                      <select
                        value={loginPortal}
                        onChange={(e) => setLoginPortal(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg bg-[#111622] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E5B84B]"
                      >
                        {activeService.loginPortals.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      {activeService.requiresPassword ? 'Tài khoản đăng nhập game *' : 'UID / OpenID nhân vật *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={accountOrUid}
                      onChange={(e) => setAccountOrUid(e.target.value)}
                      placeholder={activeService.requiresPassword ? 'Nhập tài khoản / Email...' : 'Nhập chính xác ID / OpenID...'}
                      className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E5B84B]"
                    />
                  </div>

                  {activeService.requiresPassword && (
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Mật khẩu tài khoản *</label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Nhập mật khẩu..."
                        className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E5B84B]"
                      />
                    </div>
                  )}

                  {activeService.requiresPassword && (
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Mã 2FA / Mã dự phòng (tùy chọn)
                      </label>
                      <input
                        type="text"
                        value={twoFactorCode}
                        onChange={(e) => setTwoFactorCode(e.target.value)}
                        placeholder="Nhập mã dự phòng nếu bật xác minh 2 bước"
                        className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E5B84B]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">SĐT / Zalo liên hệ *</label>
                    <input
                      type="text"
                      required
                      value={contactZalo}
                      onChange={(e) => setContactZalo(e.target.value)}
                      placeholder="09xxxxxxxx"
                      className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E5B84B]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Ghi chú cho Booster / Chuyên viên (tùy chọn)
                    </label>
                    <textarea
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="VD: Chỉ đăng nhập sau 20h, ưu tiên đánh tướng chủ lực..."
                      className="w-full p-3.5 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E5B84B]"
                    />
                  </div>
                </div>
              )}

              {/* Optional Add-ons */}
              {activeService.addons.length > 0 && (
                <div className="pt-4 border-t border-white/8 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-300">Tùy chọn nâng cao (Add-ons)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeService.addons.map((addon) => {
                      const active = selectedAddons.includes(addon.id);
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() => toggleAddon(addon.id)}
                          className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#E5B84B]/15 border-[#E5B84B] text-white'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:text-white'
                          }`}
                        >
                          <span className="text-xs font-medium flex items-center gap-2">
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border ${
                                active ? 'bg-[#E5B84B] border-[#E5B84B] text-[#090B10]' : 'border-white/25'
                              }`}
                            >
                              {active && <Check className="w-3 h-3" />}
                            </span>
                            <span>{addon.label}</span>
                          </span>
                          <span className="font-mono tabular-nums text-xs font-bold text-[#FFE7A8] shrink-0">
                            +{formatVnd(addon.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Sticky Order Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl glass-panel border border-white/12 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-lg text-white">Tóm Tắt Đơn Hàng</h3>
            <Sparkles className="w-4 h-4 text-[#E5B84B]" />
          </div>

          {activeService ? (
            <>
              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/8 space-y-1">
                <div className="text-xs text-[#FFE7A8] font-semibold">{activeService.game}</div>
                <div className="text-sm font-semibold text-white">{activeService.title}</div>
                <div className="text-xs text-slate-400 flex items-center gap-1.5 pt-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Dự kiến hoàn thành: {activeService.estimatedTime}</span>
                </div>
              </div>

              {/* Voucher Input */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#E5B84B]" />
                  <span>Mã Voucher ưu đãi</span>
                </label>
                <input
                  type="text"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder="Nhập mã VD: BOOST20"
                  className="w-full h-10 px-3 rounded-lg bg-white/[0.05] border border-white/12 text-sm font-mono text-white focus:outline-none focus:border-[#E5B84B]"
                />
                {user && user.savedVouchers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {user.savedVouchers.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setVoucherCode(c)}
                        className="px-2 py-0.5 rounded bg-white/[0.05] border border-white/10 font-mono text-[11px] text-slate-300 hover:text-[#FFE7A8] cursor-pointer"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 text-sm pt-2 border-t border-white/8">
                <div className="flex justify-between text-slate-300">
                  <span>Giá gói dịch vụ</span>
                  <span className="font-mono tabular-nums">{formatVnd(activeService.price)}</span>
                </div>
                {addonsPrice > 0 && (
                  <div className="flex justify-between text-slate-300">
                    <span>Tùy chọn thêm ({selectedAddons.length})</span>
                    <span className="font-mono tabular-nums">+{formatVnd(addonsPrice)}</span>
                  </div>
                )}
                {vipDiscount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Ưu đãi VIP {user?.vipLevel} ({vipPct}%)</span>
                    <span className="font-mono tabular-nums">-{formatVnd(vipDiscount)}</span>
                  </div>
                )}
                {voucherDiscount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Mã giảm giá ({matchedVoucher?.code})</span>
                    <span className="font-mono tabular-nums">-{formatVnd(voucherDiscount)}</span>
                  </div>
                )}
                <div className="pt-2.5 border-t border-white/10 flex justify-between items-baseline">
                  <span className="font-semibold text-white">Tổng thanh toán</span>
                  <span className="font-mono tabular-nums text-2xl font-bold text-[#E5B84B]">
                    {formatVnd(finalTotal)}
                  </span>
                </div>
              </div>

              {user && (
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Wallet className="w-3.5 h-3.5" /> Số dư ví
                  </span>
                  <span className={`font-mono font-semibold ${user.balance >= finalTotal ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatVnd(user.balance)}
                  </span>
                </div>
              )}

              {user && user.balance < finalTotal ? (
                <button
                  type="button"
                  onClick={() => navigate('/topup')}
                  className="w-full py-3.5 rounded-xl bg-amber-500 text-[#090B10] font-bold text-sm cursor-pointer"
                >
                  Số Dư Chưa Đủ · Nạp Tiền Ngay
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-shimmer w-full py-3.5 rounded-xl bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Zap className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Đang xử lý đơn...'
                      : activeService.kind === 'key'
                        ? 'Thanh Toán & Nhận Key 0 Giây'
                        : 'Xác Nhận Đặt Đơn'}
                  </span>
                </button>
              )}

              <div className="text-xs text-slate-400 flex items-start gap-2 pt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Hoàn tiền tự động 100% vào ví nếu hủy đơn trước khi triển khai.</span>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400">Hiện chưa có gói dịch vụ nào khả dụng.</p>
          )}
        </aside>
      </form>
    </div>
  );
}

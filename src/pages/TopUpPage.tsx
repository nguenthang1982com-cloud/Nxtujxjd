import React, { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  CreditCard,
  Info,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest, buildVietQrUrl, copyToClipboard, formatVnd, timeAgoVi } from '../lib/api';

const CARD_AMOUNTS = [10_000, 20_000, 30_000, 50_000, 100_000, 200_000, 300_000, 500_000, 1_000_000];
const QUICK_BANK_AMOUNTS = [50_000, 100_000, 200_000, 500_000, 1_000_000, 2_000_000];

export function TopUpPage() {
  const { data, navigate, refresh, notify } = useStore();
  const [tab, setTab] = useState<'card' | 'bank'>('bank');

  // Card Tab state
  const [selectedTelco, setSelectedTelco] = useState<string>('Viettel');
  const [cardAmount, setCardAmount] = useState<number>(100_000);
  const [serial, setSerial] = useState('');
  const [pin, setPin] = useState('');
  const [cardBusy, setCardBusy] = useState(false);

  // Bank Tab state
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [bankAmount, setBankAmount] = useState<number>(500_000);
  const [bankBusy, setBankBusy] = useState(false);
  const [qrError, setQrError] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const telcos = data?.telcoRates || [];
  const banks = data?.banks || [];

  useEffect(() => {
    if (telcos.length > 0 && !telcos.some((t) => t.telco === selectedTelco)) {
      setSelectedTelco(telcos[0].telco);
    }
  }, [telcos, selectedTelco]);

  useEffect(() => {
    if (banks.length > 0 && !banks.some((b) => b.id === selectedBankId)) {
      setSelectedBankId(banks[0].id);
    }
  }, [banks, selectedBankId]);

  if (!data) return null;

  const user = data.user;
  const activeTelco = telcos.find((t) => t.telco === selectedTelco) || telcos[0];
  const discountPct = activeTelco?.discountPercent ?? 15;
  const cardReceived = Math.floor((cardAmount * (100 - discountPct)) / 100);

  const activeBank = banks.find((b) => b.id === selectedBankId) || banks[0];
  const transferSyntax = activeBank
    ? `${activeBank.transferPrefix} ${user ? user.username : '[ten_tai_khoan]'}`
    : '';
  const qrUrl = activeBank
    ? buildVietQrUrl({
        bankCode: activeBank.bankCode,
        accountNumber: activeBank.accountNumber,
        amount: bankAmount,
        addInfo: transferSyntax,
        accountName: activeBank.accountHolder,
      })
    : '';

  const myCardHistory = (data.myDeposits || []).filter((d) => d.method === 'card');
  const myBankHistory = (data.myDeposits || []).filter((d) => d.method === 'bank');

  const copyField = async (key: string, val: string) => {
    await copyToClipboard(val);
    setCopiedKey(key);
    notify('success', `Đã sao chép ${key}`);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleCardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      notify('info', 'Vui lòng đăng nhập để nạp thẻ');
      navigate('/login');
      return;
    }
    if (cardBusy) return;
    setCardBusy(true);
    try {
      await apiRequest('/api/deposits/card', {
        method: 'POST',
        idempotent: true,
        body: { telco: selectedTelco, amount: cardAmount, serial: serial.trim(), pin: pin.trim() },
      });
      setSerial('');
      setPin('');
      await refresh();
      notify('success', 'Đã gửi thẻ cào thành công!', 'Hệ thống đang kiểm tra và cộng tiền tự động.');
    } catch (err) {
      notify('error', 'Gửi thẻ thất bại', (err as Error).message);
    } finally {
      setCardBusy(false);
    }
  };

  const handleBankClaim = async () => {
    if (!user) {
      notify('info', 'Vui lòng đăng nhập để ghi nhận nạp Bank');
      navigate('/login');
      return;
    }
    if (!activeBank || bankBusy) return;
    setBankBusy(true);
    try {
      await apiRequest('/api/deposits/bank-claim', {
        method: 'POST',
        idempotent: true,
        body: { bankId: activeBank.id, amount: bankAmount },
      });
      await refresh();
      notify(
        'success',
        'Đã ghi nhận lệnh chuyển khoản VietQR!',
        `Hệ thống đang đối soát giao dịch ${formatVnd(bankAmount)} với nội dung ${transferSyntax}.`
      );
    } catch (err) {
      notify('error', 'Lỗi ghi nhận nạp Bank', (err as Error).message);
    } finally {
      setBankBusy(false);
    }
  };

  const renderStatus = (status: string, reason?: string) => {
    if (status === 'approved') return <span className="text-emerald-400 font-semibold">Thành công</span>;
    if (status === 'rejected')
      return <span className="text-rose-400 font-semibold">Thẻ sai / Từ chối {reason ? `(${reason})` : ''}</span>;
    return <span className="text-amber-400 font-semibold">Chờ duyệt</span>;
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 lg:px-6 space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#E5B84B]">Tự động cộng tiền · Tự động tính Top Nạp & Hạng VIP</div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mt-1">Cổng Nạp Tiền Tự Động</h1>
        </div>
        {user && (
          <div className="px-4 py-2.5 rounded-xl glass-panel border border-white/10 text-sm">
            Số dư hiện tại:{' '}
            <strong className="font-mono tabular-nums text-[#E5B84B] text-base">{formatVnd(user.balance)}</strong>
          </div>
        )}
      </div>

      {/* 2 Big Visual Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => setTab('bank')}
          className={`p-5 rounded-2xl border text-left flex items-center gap-4 transition-all cursor-pointer ${
            tab === 'bank'
              ? 'bg-[#E5B84B]/12 border-[#E5B84B] shadow-lg shadow-[#E5B84B]/10'
              : 'glass-panel border-white/10 hover:border-white/25'
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-[#E5B84B]/15 border border-[#E5B84B]/35 flex items-center justify-center text-[#FFE7A8] shrink-0">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <div className="font-display font-bold text-lg text-white">Nạp Bank / Ví Điện Tử (VietQR)</div>
            <div className="text-xs text-emerald-400 font-medium mt-0.5">
              Thực nhận 100% · 0% chiết khấu · Tự động cộng sau 10 giây
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab('card')}
          className={`p-5 rounded-2xl border text-left flex items-center gap-4 transition-all cursor-pointer ${
            tab === 'card'
              ? 'bg-[#E5B84B]/12 border-[#E5B84B] shadow-lg shadow-[#E5B84B]/10'
              : 'glass-panel border-white/10 hover:border-white/25'
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-300 shrink-0">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <div className="font-display font-bold text-lg text-white">Nạp Thẻ Cào Tự Động (8 Nhà Mạng)</div>
            <div className="text-xs text-slate-300 mt-0.5">
              Zing, Garena, Viettel, Mobifone, Vinaphone, Vietnamobile, Gate, Vcoin
            </div>
          </div>
        </button>
      </div>

      {/* TAB 1: CARD DEPOSIT */}
      {tab === 'card' && (
        <div className="space-y-8">
          <form onSubmit={handleCardSubmit} className="rounded-2xl glass-panel border border-white/10 p-6 sm:p-7 space-y-6">
            <div className="space-y-3">
              <div className="text-sm font-semibold text-white">1. Chọn nhà mạng thẻ cào</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {telcos.map((t) => {
                  const active = selectedTelco === t.telco;
                  return (
                    <button
                      key={t.telco}
                      type="button"
                      onClick={() => setSelectedTelco(t.telco)}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-white/[0.08] border-[#E5B84B] shadow-md'
                          : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-base text-white">{t.telco}</span>
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: t.accentColor }}
                        />
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        Chiết khấu: <span className="font-mono text-[#FFE7A8] font-semibold">{t.discountPercent}%</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-sm font-semibold text-white">2. Chọn mệnh giá thẻ</div>
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
                {CARD_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCardAmount(amt)}
                    className={`py-2.5 px-2 rounded-lg border font-mono tabular-nums text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      cardAmount === amt
                        ? 'bg-[#E5B84B] border-[#E5B84B] text-[#090B10]'
                        : 'bg-white/[0.03] border-white/10 text-slate-200 hover:border-white/30'
                    }`}
                  >
                    {(amt / 1000).toLocaleString('vi-VN')}K
                  </button>
                ))}
              </div>
            </div>

            {/* Live Calculation Box */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-white/[0.04] border border-white/8">
              <div>
                <div className="text-xs text-slate-400">Mệnh giá chọn</div>
                <div className="font-mono tabular-nums text-lg font-bold text-white mt-0.5">
                  {formatVnd(cardAmount)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Chiết khấu nhà mạng ({selectedTelco})</div>
                <div className="font-mono tabular-nums text-lg font-bold text-amber-400 mt-0.5">
                  -{discountPct}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Số tiền thực nhận vào ví</div>
                <div className="font-mono tabular-nums text-xl font-bold text-emerald-400 mt-0.5">
                  +{formatVnd(cardReceived)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Số Seri thẻ *</label>
                <input
                  type="text"
                  required
                  value={serial}
                  onChange={(e) => setSerial(e.target.value)}
                  placeholder="Nhập 8–20 ký tự số Seri..."
                  className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/12 font-mono text-sm text-white focus:outline-none focus:border-[#E5B84B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Mã thẻ cào *</label>
                <input
                  type="text"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Nhập 8–20 ký tự mã thẻ..."
                  className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/12 font-mono text-sm text-white focus:outline-none focus:border-[#E5B84B]"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-xs text-slate-400 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#E5B84B] shrink-0" />
                <span>Vui lòng chọn đúng mệnh giá. Sai mệnh giá sẽ không được cộng đủ giá trị thẻ.</span>
              </p>
              <button
                type="submit"
                disabled={cardBusy}
                className="btn-shimmer px-8 py-3 rounded-xl bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {cardBusy ? 'Đang gửi thẻ...' : 'Nạp Thẻ Ngay'}
              </button>
            </div>
          </form>

          {/* Personal Card History */}
          <div className="rounded-2xl glass-panel border border-white/10 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/8">
              <h2 className="font-display font-bold text-lg text-white">Lịch Sử Nạp Thẻ Cào Cá Nhân</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 border-b border-white/8 bg-white/[0.02]">
                  <tr>
                    <th className="py-3 px-4">Nhà mạng</th>
                    <th className="py-3 px-4">Số Seri / Mã thẻ</th>
                    <th className="py-3 px-4 text-right">Mệnh giá</th>
                    <th className="py-3 px-4 text-right">Thực nhận</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {!user ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                        Đăng nhập để xem lịch sử nạp thẻ của bạn.
                      </td>
                    </tr>
                  ) : myCardHistory.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                        Bạn chưa có giao dịch nạp thẻ nào.
                      </td>
                    </tr>
                  ) : (
                    myCardHistory.map((d) => (
                      <tr key={d.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-semibold text-white">{d.provider}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-300">
                          <div>Seri: {d.serial}</div>
                          <div className="text-slate-500">Mã: {d.pinMasked}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                          {formatVnd(d.amount)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#FFE7A8]">
                          +{formatVnd(d.receivedAmount)}
                        </td>
                        <td className="py-3 px-4 text-xs">{renderStatus(d.status, d.rejectReason)}</td>
                        <td className="py-3 px-4 text-right text-xs text-slate-400">{timeAgoVi(d.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BANK / VIETQR */}
      {tab === 'bank' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Bank Selector + Account Details + Auto Transfer Syntax */}
            <div className="lg:col-span-7 rounded-2xl glass-panel border border-white/10 p-6 space-y-6">
              <div className="space-y-2.5">
                <div className="text-sm font-semibold text-white">1. Chọn ngân hàng / ví thụ hưởng</div>
                <div className="flex flex-wrap gap-2">
                  {banks.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSelectedBankId(b.id);
                        setQrError(false);
                      }}
                      className={`px-4 py-2.5 rounded-xl border text-sm font-semibold flex items-center gap-2 cursor-pointer transition-all ${
                        activeBank?.id === b.id
                          ? 'bg-[#E5B84B] border-[#E5B84B] text-[#090B10]'
                          : 'bg-white/[0.04] border-white/10 text-slate-200 hover:border-white/30'
                      }`}
                    >
                      <Building2 className="w-4 h-4" />
                      <span>{b.bankName}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-sm font-semibold text-white">2. Nhập số tiền muốn nạp (tự điền vào mã VietQR)</div>
                <div className="flex flex-wrap gap-2">
                  {QUICK_BANK_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setBankAmount(amt);
                        setQrError(false);
                      }}
                      className={`px-3 py-1.5 rounded-lg border font-mono tabular-nums text-xs font-semibold cursor-pointer ${
                        bankAmount === amt
                          ? 'bg-[#E5B84B]/20 border-[#E5B84B] text-[#FFE7A8]'
                          : 'bg-white/[0.03] border-white/10 text-slate-300'
                      }`}
                    >
                      {formatVnd(amt)}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={10_000}
                  step={10_000}
                  value={bankAmount}
                  onChange={(e) => {
                    setBankAmount(Math.max(10_000, Number(e.target.value) || 0));
                    setQrError(false);
                  }}
                  className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/12 font-mono text-base font-bold text-[#FFE7A8] focus:outline-none focus:border-[#E5B84B]"
                />
              </div>

              {activeBank && (
                <div className="space-y-2.5">
                  {[
                    { label: 'Ngân hàng', value: activeBank.bankName },
                    { label: 'Số tài khoản', value: activeBank.accountNumber, mono: true },
                    { label: 'Chủ tài khoản', value: activeBank.accountHolder },
                    { label: 'Chi nhánh', value: activeBank.branch || 'Toàn quốc' },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="px-4 py-3 rounded-xl bg-white/[0.03] border border-white/8 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-[11px] text-slate-400">{row.label}</div>
                        <div className={`text-sm font-semibold text-white mt-0.5 ${row.mono ? 'font-mono text-base text-[#FFE7A8]' : ''}`}>
                          {row.value}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyField(row.label, row.value)}
                        className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {copiedKey === row.label ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>Copy</span>
                      </button>
                    </div>
                  ))}

                  {/* Glowing Auto Transfer Content Box */}
                  <div className="p-4 rounded-xl bg-[#E5B84B]/12 border border-[#E5B84B]/55 shadow-[0_0_30px_-10px_rgba(229,184,75,0.45)] flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-[#FFE7A8]">
                        Nội dung chuyển khoản bắt buộc (Tự động theo tài khoản)
                      </div>
                      <div className="font-mono text-lg sm:text-xl font-bold text-white mt-1 tracking-wide">
                        {transferSyntax}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyField('Nội dung chuyển khoản', transferSyntax)}
                      className="px-4 py-2 rounded-lg bg-[#E5B84B] text-[#090B10] font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {copiedKey === 'Nội dung chuyển khoản' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span>Copy Nội Dung</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Live VietQR Code Showcase */}
            <div className="lg:col-span-5 rounded-2xl glass-panel border border-white/12 p-6 text-center space-y-5">
              <div>
                <h2 className="font-display font-bold text-xl text-white">Quét Mã VietQR Tự Động</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Mở ứng dụng Ngân hàng hoặc Ví điện tử quét mã để tự điền sẵn số tiền & nội dung.
                </p>
              </div>

              <div className="mx-auto max-w-[290px] rounded-2xl bg-white p-3.5 shadow-2xl">
                {activeBank && !qrError ? (
                  <img
                    src={qrUrl}
                    alt={`VietQR ${activeBank.bankName}`}
                    referrerPolicy="no-referrer"
                    onError={() => setQrError(true)}
                    className="w-full h-auto rounded-lg"
                  />
                ) : (
                  <div className="aspect-square rounded-xl bg-slate-100 text-slate-900 p-5 flex flex-col items-center justify-center gap-2">
                    <QrCode className="w-16 h-16 text-slate-800" />
                    <div className="font-bold text-sm">{activeBank?.bankName}</div>
                    <div className="font-mono text-xs">{activeBank?.accountNumber}</div>
                    <div className="font-mono text-xs font-bold text-amber-700">{transferSyntax}</div>
                  </div>
                )}
              </div>

              <div className="text-xs text-slate-300 space-y-1">
                <div>
                  Số tiền nạp: <strong className="font-mono text-[#FFE7A8]">{formatVnd(bankAmount)}</strong> (Thực nhận 100%)
                </div>
                <div className="text-slate-400 flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Tự động đối soát & cộng vào Top Nạp + Hạng VIP</span>
                </div>
              </div>

              <button
                type="button"
                disabled={bankBusy}
                onClick={handleBankClaim}
                className="btn-shimmer w-full py-3 rounded-xl bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
              >
                {bankBusy ? 'Đang gửi yêu cầu đối soát...' : 'Tôi Đã Chuyển Khoản · Gửi Xác Nhận'}
              </button>
            </div>
          </div>

          {/* Personal Bank History */}
          <div className="rounded-2xl glass-panel border border-white/10 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/8">
              <h2 className="font-display font-bold text-lg text-white">Lịch Sử Nạp Bank / VietQR Cá Nhân</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 border-b border-white/8 bg-white/[0.02]">
                  <tr>
                    <th className="py-3 px-4">Ngân hàng</th>
                    <th className="py-3 px-4">Nội dung CK</th>
                    <th className="py-3 px-4 text-right">Số tiền nạp</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {!user ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                        Đăng nhập để xem lịch sử nạp Bank cá nhân.
                      </td>
                    </tr>
                  ) : myBankHistory.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                        Chưa có giao dịch chuyển khoản nào được ghi nhận.
                      </td>
                    </tr>
                  ) : (
                    myBankHistory.map((d) => (
                      <tr key={d.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-semibold text-white">{d.provider}</td>
                        <td className="py-3 px-4 font-mono text-xs text-[#FFE7A8]">{d.transferContent}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-400">
                          +{formatVnd(d.receivedAmount)}
                        </td>
                        <td className="py-3 px-4 text-xs">{renderStatus(d.status, d.rejectReason)}</td>
                        <td className="py-3 px-4 text-right text-xs text-slate-400">{timeAgoVi(d.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

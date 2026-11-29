import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Check,
  ChevronDown,
  Copy,
  Gift,
  MessageSquare,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest, copyToClipboard, formatVnd, timeAgoVi } from '../lib/api';
import type { WheelPrize } from '../types';

/* ===================== 1. DAILY CHECK-IN PAGE ===================== */
export function CheckInPage() {
  const { data, navigate, refresh, notify } = useStore();
  const [claiming, setClaiming] = useState(false);

  if (!data) return null;
  const user = data.user;
  const rewards = data.checkInRewards || [];
  const today = new Date().toISOString().slice(0, 10);
  const claimedToday = user?.lastCheckInDate === today;

  const handleClaim = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setClaiming(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/checkin/claim', { method: 'POST' });
      await refresh();
      notify('success', 'Điểm danh thành công!', res.message);
    } catch (err) {
      notify('error', 'Không thể điểm danh', (err as Error).message);
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 lg:px-6 space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#E5B84B]">Chuỗi 7 ngày liên tiếp · Nhận Xu, Voucher & Lượt Quay</div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mt-1">Điểm Danh Hằng Ngày & Nhiệm Vụ</h1>
        </div>
        <button
          type="button"
          disabled={claiming || claimedToday}
          onClick={handleClaim}
          className="btn-shimmer px-7 py-3 rounded-xl bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-bold text-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <CalendarCheck className="w-4 h-4" />
          <span>{claimedToday ? 'Đã Điểm Danh Hôm Nay' : claiming ? 'Đang nhận quà...' : 'Điểm Danh Nhận Quà Ngay'}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5">
        {rewards.map((item) => {
          const streak = user?.checkInStreak || 0;
          const done = item.day <= streak;
          const isNext = !claimedToday && item.day === (streak % 7) + 1;
          return (
            <div
              key={item.day}
              className={`rounded-2xl p-4 border text-center flex flex-col justify-between gap-3 ${
                done
                  ? 'bg-emerald-500/10 border-emerald-500/35'
                  : isNext
                    ? 'bg-[#E5B84B]/12 border-[#E5B84B] shadow-lg shadow-[#E5B84B]/15'
                    : 'glass-panel border-white/10'
              }`}
            >
              <div className="text-xs font-semibold text-slate-400">Ngày {item.day}</div>
              <div className="mx-auto w-11 h-11 rounded-xl bg-white/[0.06] flex items-center justify-center text-[#FFE7A8]">
                {done ? <Check className="w-6 h-6 text-emerald-400" /> : <Gift className="w-5 h-5" />}
              </div>
              <div className="font-display font-bold text-sm text-white">{item.label}</div>
              <div className="text-[11px] font-medium">
                {done ? (
                  <span className="text-emerald-400">Đã nhận</span>
                ) : isNext ? (
                  <span className="text-[#FFE7A8]">Hôm nay</span>
                ) : (
                  <span className="text-slate-500">Chưa mở</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Daily Missions */}
      <div className="rounded-2xl glass-panel border border-white/10 p-6 space-y-4">
        <h2 className="font-display font-bold text-xl text-white">Nhiệm Vụ Nhận Ưu Đãi Thành Viên</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: 'Nạp Bank VietQR từ 100K', reward: 'Tự động tính Top Tuần & Thăng hạng VIP', cta: 'Nạp ngay', path: '/topup' },
            { title: 'Giới thiệu bạn bè (Affiliate)', reward: `Nhận ngay ${user?.affiliateRate || 5}% hoa hồng vĩnh viễn`, cta: 'Lấy link mời', path: '/affiliate' },
            { title: 'Săn mã giảm giá Giờ Vàng', reward: 'Lưu Voucher giảm đến 100.000đ', cta: 'Săn Voucher', path: '/vouchers' },
          ].map((m) => (
            <div key={m.title} className="p-4 rounded-xl bg-white/[0.03] border border-white/8 flex flex-col justify-between gap-3">
              <div>
                <div className="font-semibold text-white text-sm">{m.title}</div>
                <div className="text-xs text-[#FFE7A8] mt-1">{m.reward}</div>
              </div>
              <button
                type="button"
                onClick={() => navigate(m.path)}
                className="w-full py-2 rounded-lg bg-white/[0.07] hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
              >
                {m.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ===================== 2. AFFILIATE PAGE ===================== */
export function AffiliatePage() {
  const { data, navigate, notify } = useStore();
  if (!data) return null;
  const user = data.user;

  const refUrl = user ? `${window.location.origin}/#/register?ref=${user.username}` : '';

  return (
    <div className="max-w-[1200px] mx-auto px-4 lg:px-6 space-y-8 pb-12">
      <div>
        <div className="text-xs font-medium text-[#E5B84B]">Chương trình Cộng Tác Viên · Hoa hồng tự động vào ví</div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mt-1">Tiếp Thị Liên Kết (Affiliate)</h1>
      </div>

      {!user ? (
        <div className="rounded-2xl glass-panel border border-white/10 p-10 text-center space-y-4">
          <p className="text-base text-slate-300">Đăng nhập tài khoản để nhận đường dẫn giới thiệu riêng và theo dõi hoa hồng.</p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="px-6 py-3 rounded-xl bg-[#E5B84B] text-[#090B10] font-bold text-sm cursor-pointer"
          >
            Đăng Nhập Ngay
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl glass-panel border border-white/10 p-5">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#E5B84B]" /> Thành viên đã mời
              </div>
              <div className="font-mono tabular-nums text-3xl font-bold text-white mt-2">{user.invitedCount}</div>
            </div>
            <div className="rounded-2xl glass-panel border border-white/10 p-5">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Share2 className="w-4 h-4 text-[#E5B84B]" /> Mức hoa hồng hiện tại
              </div>
              <div className="font-mono tabular-nums text-3xl font-bold text-[#FFE7A8] mt-2">{user.affiliateRate}%</div>
            </div>
            <div className="rounded-2xl glass-panel border border-white/10 p-5">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-emerald-400" /> Tổng hoa hồng đã nhận
              </div>
              <div className="font-mono tabular-nums text-3xl font-bold text-emerald-400 mt-2">
                {formatVnd(user.affiliateEarnings)}
              </div>
            </div>
          </div>

          <div className="rounded-2xl glass-panel border border-[#E5B84B]/30 p-6 space-y-3">
            <div className="text-sm font-semibold text-white">Liên kết giới thiệu độc quyền của bạn</div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                readOnly
                value={refUrl}
                className="flex-1 h-11 px-4 rounded-lg bg-black/40 border border-white/12 font-mono text-sm text-[#FFE7A8]"
              />
              <button
                type="button"
                onClick={async () => {
                  await copyToClipboard(refUrl);
                  notify('success', 'Đã sao chép liên kết giới thiệu!');
                }}
                className="btn-shimmer px-6 h-11 rounded-lg bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Copy Link Mời</span>
              </button>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Mỗi khi người dùng đăng ký qua link của bạn và nạp tiền thành công (Thẻ cào hoặc VietQR Bank), hệ thống tự động cộng{' '}
              <strong className="text-white">{user.affiliateRate}%</strong> giá trị thực nhận thẳng vào số dư ví của bạn.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

/* ===================== 3. SUPPORT, WARRANTY TICKETS & FAQ PAGE ===================== */
const FAQ_ITEMS = [
  {
    q: 'Mua Acc tại KRONOS SHOP có nhận ngay tài khoản không?',
    a: 'Có. Hệ thống vận hành tự động 100%. Ngay khi bấm xác nhận mua bằng số dư ví, tài khoản, mật khẩu và ghi chú bảo mật hiển thị tức thì trong 0 giây và lưu vĩnh viễn ở mục Acc Đã Mua.',
  },
  {
    q: 'Chính sách Bảo Hành 1 Đổi 1 áp dụng trong trường hợp nào?',
    a: 'Mọi tài khoản ghi nhãn Trắng Thông Tin / Bảo Hành 1 Đổi 1 được cam kết không tranh chấp, không sai mật khẩu. Nếu phát sinh lỗi kỹ thuật hoặc sai mô tả, khách hàng tạo Phiếu Bảo Hành để được đổi Acc tương đương hoặc hoàn tiền 100% vào ví.',
  },
  {
    q: 'Nạp tiền qua chuyển khoản ngân hàng VietQR mất bao lâu?',
    a: 'Chuyển khoản đúng số tài khoản và đúng nội dung tự động (NAPSHOP [tên_tài_khoản]), hệ thống đối soát và cộng đủ 100% giá trị vào ví trong vòng 10–30 giây.',
  },
  {
    q: 'Dịch vụ Cày Thuê có đảm bảo an toàn cho tài khoản game không?',
    a: '100% đơn cày thuê được thực hiện thủ công bởi đội ngũ Booster tuyển chọn (Thách Đấu / Radiant), không dùng phần mềm thứ 3. Khách hàng có thể theo dõi % tiến độ trực tiếp trên website.',
  },
];

export function SupportPage() {
  const { data, navigate, refresh, notify } = useStore();
  const initialRef = useMemo(() => {
    const hash = window.location.hash;
    const idx = hash.indexOf('?');
    return idx !== -1 ? new URLSearchParams(hash.slice(idx + 1)).get('ref') || '' : '';
  }, []);

  const [orderRef, setOrderRef] = useState(initialRef);
  const [category, setCategory] = useState<'warranty' | 'order' | 'deposit' | 'other'>('warranty');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  if (!data) return null;
  const user = data.user;
  const tickets = data.myTickets || [];
  const activeTicket = tickets.find((t) => t.id === activeTicketId) || tickets[0] || null;

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/api/tickets', {
        method: 'POST',
        body: { orderRef: orderRef || 'CHUNG', category, subject, message },
      });
      setSubject('');
      setMessage('');
      await refresh();
      notify('success', 'Đã gửi phiếu bảo hành / hỗ trợ!', 'Đội ngũ CSKH sẽ phản hồi sớm nhất.');
    } catch (err) {
      notify('error', 'Lỗi tạo phiếu', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    try {
      await apiRequest(`/api/tickets/${activeTicket.id}/reply`, {
        method: 'POST',
        body: { content: replyText.trim() },
      });
      setReplyText('');
      await refresh();
      notify('success', 'Đã gửi phản hồi');
    } catch (err) {
      notify('error', 'Không thể gửi phản hồi', (err as Error).message);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 lg:px-6 space-y-10 pb-12">
      <div>
        <div className="text-xs font-medium text-[#E5B84B]">Trung tâm Bảo Hành 1 Đổi 1 & Giải Đáp Khách Hàng</div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mt-1">Hỗ Trợ & Phiếu Bảo Hành (Ticket)</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Create Ticket Form */}
        <form
          onSubmit={handleCreateTicket}
          className="lg:col-span-5 rounded-2xl glass-panel border border-white/10 p-6 space-y-4"
        >
          <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <Ticket className="w-5 h-5 text-[#E5B84B]" />
            <span>Tạo Phiếu Bảo Hành / Khiếu Nại</span>
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Mã Đơn / Mã Acc</label>
              <input
                type="text"
                value={orderRef}
                onChange={(e) => setOrderRef(e.target.value)}
                placeholder="#MS9024 / ORD-8841"
                className="w-full h-10 px-3 rounded-lg bg-white/[0.05] border border-white/12 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Phân loại</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as 'warranty' | 'order' | 'deposit' | 'other')}
                className="w-full h-10 px-3 rounded-lg bg-[#111622] border border-white/12 text-xs text-white"
              >
                <option value="warranty">Bảo hành Acc 1 đổi 1</option>
                <option value="order">Đơn cày thuê / Nạp game</option>
                <option value="deposit">Nạp thẻ / Chuyển khoản</option>
                <option value="other">Hỗ trợ khác</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Tiêu đề yêu cầu *</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="VD: Hỗ trợ kiểm tra thông tin đăng nhập Acc #MS9024"
              className="w-full h-10 px-3 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Nội dung chi tiết *</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Mô tả chi tiết vấn đề để CSKH xử lý nhanh nhất..."
              className="w-full p-3 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="btn-shimmer w-full py-3 rounded-xl bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
          >
            {busy ? 'Đang gửi phiếu...' : 'Gửi Phiếu Hỗ Trợ'}
          </button>
        </form>

        {/* My Tickets & Thread */}
        <div className="lg:col-span-7 rounded-2xl glass-panel border border-white/10 p-6 space-y-5">
          <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[#E5B84B]" />
            <span>Danh Sách Phiếu Hỗ Trợ Của Bạn ({tickets.length})</span>
          </h2>

          {!user ? (
            <p className="text-sm text-slate-400">Đăng nhập để quản lý và xem phản hồi từ đội ngũ bảo hành.</p>
          ) : tickets.length === 0 ? (
            <p className="text-sm text-slate-400">Bạn chưa gửi phiếu bảo hành nào.</p>
          ) : (
            <div className="space-y-4">
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {tickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTicketId(t.id)}
                    className={`px-3.5 py-2 rounded-xl border text-left shrink-0 cursor-pointer ${
                      activeTicket?.id === t.id
                        ? 'bg-[#E5B84B]/15 border-[#E5B84B] text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-300'
                    }`}
                  >
                    <div className="font-mono text-xs font-bold text-[#FFE7A8]">{t.ticketCode}</div>
                    <div className="text-xs max-w-[180px] truncate">{t.subject}</div>
                  </button>
                ))}
              </div>

              {activeTicket && (
                <div className="rounded-xl bg-black/30 border border-white/8 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/8">
                    <div>
                      <div className="font-semibold text-white text-sm">{activeTicket.subject}</div>
                      <div className="text-xs text-slate-400">Mã đơn liên kết: {activeTicket.orderRef}</div>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        activeTicket.status === 'resolved'
                          ? 'text-emerald-400'
                          : activeTicket.status === 'in_progress'
                            ? 'text-sky-400'
                            : 'text-amber-400'
                      }`}
                    >
                      {activeTicket.status === 'resolved'
                        ? 'Đã giải quyết'
                        : activeTicket.status === 'in_progress'
                          ? 'Đang xử lý'
                          : 'Đang chờ tiếp nhận'}
                    </span>
                  </div>

                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                    {activeTicket.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`p-3 rounded-xl text-xs leading-relaxed ${
                          m.sender === 'admin'
                            ? 'bg-[#E5B84B]/12 border border-[#E5B84B]/30 text-white'
                            : 'bg-white/[0.05] border border-white/8 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-bold text-[#FFE7A8]">{m.senderName}</span>
                          <span className="text-slate-500">{timeAgoVi(m.createdAt)}</span>
                        </div>
                        <p>{m.content}</p>
                      </div>
                    ))}
                  </div>

                  {activeTicket.status !== 'resolved' && (
                    <form onSubmit={handleReply} className="flex gap-2">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Nhập nội dung phản hồi thêm..."
                        className="flex-1 h-10 px-3 rounded-lg bg-white/[0.05] border border-white/12 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="px-4 h-10 rounded-lg bg-[#E5B84B] text-[#090B10] font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" /> Gửi
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* FAQ Accordion */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-2xl text-white flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#E5B84B]" />
          <span>Hướng Dẫn & Chính Sách Bảo Hành (FAQ)</span>
        </h2>
        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q} className="rounded-xl glass-panel border border-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="font-display font-semibold text-base text-white">{item.q}</span>
                  <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && (
                  <div className="px-5 pb-4 text-sm text-slate-300 leading-relaxed border-t border-white/6 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/* ===================== 4. MINI-GAME 60FPS WHEEL / CHEST / CARD PAGE ===================== */
export function MiniGamePage() {
  const { data, navigate, refresh, notify } = useStore();
  const initialMode = useMemo(() => {
    const hash = window.location.hash;
    const idx = hash.indexOf('?');
    const m = idx !== -1 ? new URLSearchParams(hash.slice(idx + 1)).get('mode') : 'wheel';
    return m === 'chest' || m === 'card' ? m : 'wheel';
  }, []);

  const [mode, setMode] = useState<'wheel' | 'chest' | 'card'>(initialMode);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [wonPrize, setWonPrize] = useState<WheelPrize | null>(null);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);

  if (!data) return null;
  const user = data.user;
  const prizes = data.wheelPrizes || [];

  const handlePlay = async (pickIdx?: number) => {
    if (!user) {
      notify('info', 'Vui lòng đăng nhập để tham gia Mini-Game');
      navigate('/login');
      return;
    }
    if (spinning) return;
    setSpinning(true);
    setWonPrize(null);
    if (pickIdx !== undefined) setPickedIndex(pickIdx);

    try {
      const res = await apiRequest<{ prize: WheelPrize; prizeIndex: number }>('/api/wheel/spin', {
        method: 'POST',
        idempotent: true,
        body: { mode },
      });

      if (mode === 'wheel' && prizes.length > 0) {
        const segAngle = 360 / prizes.length;
        const targetAngle = 360 - (res.prizeIndex * segAngle + segAngle / 2);
        const nextRot = rotation + 360 * 5 + ((targetAngle - (rotation % 360) + 360) % 360);
        setRotation(nextRot);
        window.setTimeout(async () => {
          setWonPrize(res.prize);
          setSpinning(false);
          await refresh();
          notify('success', `Chúc mừng bạn trúng ${res.prize.label}!`);
        }, 4100);
      } else {
        window.setTimeout(async () => {
          setWonPrize(res.prize);
          setSpinning(false);
          await refresh();
          notify('success', `Chúc mừng bạn nhận được ${res.prize.label}!`);
        }, 700);
      }
    } catch (err) {
      setSpinning(false);
      notify('error', 'Không thể thực hiện', (err as Error).message);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 lg:px-6 space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#E5B84B]">Tỷ lệ minh bạch · Cộng thưởng tự động vào ví</div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mt-1">Vòng Quay Siêu Cấp & Rương Kho Báu</h1>
        </div>
        <div className="flex items-center gap-2 p-1 rounded-xl bg-white/[0.04] border border-white/10">
          {[
            { id: 'wheel', label: 'Vòng Quay 60FPS' },
            { id: 'chest', label: 'Mở Rương Kho Báu' },
            { id: 'card', label: 'Lật Thẻ VIP' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id as 'wheel' | 'chest' | 'card');
                setWonPrize(null);
                setPickedIndex(null);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === m.id ? 'bg-[#E5B84B] text-[#090B10]' : 'text-slate-300 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
        <div className="lg:col-span-7 rounded-2xl glass-panel border border-white/10 p-6 sm:p-8 flex flex-col items-center justify-center gap-6 min-h-[440px]">
          {mode === 'wheel' && prizes.length > 0 && (
            <>
              <div className="relative w-[300px] h-[300px] sm:w-[350px] sm:h-[350px]">
                {/* Top pointer */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[22px] border-l-transparent border-r-transparent border-t-[#E5B84B] drop-shadow-lg" />

                <svg
                  viewBox="0 0 200 200"
                  className="w-full h-full rounded-full border-4 border-[#E5B84B]/60 shadow-[0_0_50px_rgba(229,184,75,0.2)]"
                  style={{
                    transform: `rotate(${rotation}deg)`,
                    transition: spinning ? 'transform 4s cubic-bezier(0.15, 0.85, 0.15, 1)' : 'none',
                  }}
                >
                  {prizes.map((p, i) => {
                    const angle = 360 / prizes.length;
                    const start = (i * angle - 90) * (Math.PI / 180);
                    const end = ((i + 1) * angle - 90) * (Math.PI / 180);
                    const x1 = 100 + 100 * Math.cos(start);
                    const y1 = 100 + 100 * Math.sin(start);
                    const x2 = 100 + 100 * Math.cos(end);
                    const y2 = 100 + 100 * Math.sin(end);
                    const largeArc = angle > 180 ? 1 : 0;
                    const midDeg = i * angle + angle / 2;
                    return (
                      <g key={p.id}>
                        <path
                          d={`M100,100 L${x1},${y1} A100,100 0 ${largeArc},1 ${x2},${y2} Z`}
                          fill={p.color}
                          stroke="rgba(255,255,255,0.14)"
                          strokeWidth="0.8"
                        />
                        <text
                          x="100"
                          y="24"
                          fill="#FFE7A8"
                          fontSize="6.4"
                          fontWeight="700"
                          textAnchor="middle"
                          transform={`rotate(${midDeg}, 100, 100)`}
                        >
                          {p.label}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx="100" cy="100" r="18" fill="#090B10" stroke="#E5B84B" strokeWidth="3" />
                </svg>
              </div>

              <button
                type="button"
                disabled={spinning}
                onClick={() => handlePlay()}
                className="btn-shimmer px-9 py-3.5 rounded-xl bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-bold text-base shadow-lg shadow-[#E5B84B]/20 cursor-pointer disabled:opacity-50"
              >
                {spinning
                  ? 'Đang quay...'
                  : user && user.freeSpins > 0
                    ? `Quay Miễn Phí (Còn ${user.freeSpins} lượt)`
                    : `Quay Ngay · ${formatVnd(data.system.wheelSpinCost)}`}
              </button>
            </>
          )}

          {mode === 'chest' && (
            <div className="w-full space-y-6 text-center">
              <h2 className="font-display font-bold text-xl text-white">Chọn 1 Rương Kho Báu Hoàng Kim</h2>
              <div className="grid grid-cols-3 gap-4">
                {[0, 1, 2].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={spinning}
                    onClick={() => handlePlay(idx)}
                    className={`rounded-2xl p-5 border transition-all cursor-pointer flex flex-col items-center gap-3 ${
                      pickedIndex === idx && wonPrize
                        ? 'bg-[#E5B84B]/18 border-[#E5B84B]'
                        : 'bg-white/[0.03] border-white/10 hover:border-[#E5B84B]/50 hover:-translate-y-1'
                    }`}
                  >
                    <Gift className="w-12 h-12 text-[#E5B84B]" />
                    <span className="font-display font-bold text-sm text-white">Rương #{idx + 1}</span>
                  </button>
                ))}
              </div>
              <div className="text-xs text-slate-400">
                {user && user.freeSpins > 0
                  ? `Bạn có ${user.freeSpins} lượt mở miễn phí`
                  : `Chi phí: ${formatVnd(data.system.wheelSpinCost)} / lần mở`}
              </div>
            </div>
          )}

          {mode === 'card' && (
            <div className="w-full space-y-6 text-center">
              <h2 className="font-display font-bold text-xl text-white">Chọn 1 Thẻ Bài Nhân Phẩm</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {[0, 1, 2, 3].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={spinning}
                    onClick={() => handlePlay(idx)}
                    className={`aspect-[3/4] rounded-2xl border p-4 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                      pickedIndex === idx && wonPrize
                        ? 'bg-[#E5B84B]/20 border-[#E5B84B]'
                        : 'bg-gradient-to-b from-[#161C2B] to-[#0D111A] border-white/12 hover:border-[#E5B84B]'
                    }`}
                  >
                    <Sparkles className="w-8 h-8 text-[#E5B84B]" />
                    <span className="font-display font-bold text-xs text-white">
                      {pickedIndex === idx && wonPrize ? wonPrize.label : `Thẻ Bí Ẩn #${idx + 1}`}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {wonPrize && (
            <div className="w-full p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-center">
              <div className="text-xs text-emerald-300 font-semibold">CHÚC MỪNG TRÚNG THƯỞNG</div>
              <div className="font-display font-bold text-2xl text-[#FFE7A8] mt-1">{wonPrize.label}</div>
              <div className="text-xs text-slate-300 mt-1">Phần thưởng đã được cộng tự động vào tài khoản của bạn.</div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl glass-panel border border-white/10 p-6 space-y-4">
          <h3 className="font-display font-bold text-lg text-white">Cơ Cấu Phần Thưởng</h3>
          <div className="divide-y divide-white/8 text-sm">
            {prizes.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between">
                <span className="text-white font-medium">{p.label}</span>
                <span className="text-xs text-slate-400">
                  {p.type === 'balance'
                    ? 'Cộng thẳng ví'
                    : p.type === 'acc_random'
                      ? 'Giao Acc ngay'
                      : p.type === 'voucher'
                        ? `Mã ${p.voucherCode}`
                        : 'Xu thưởng VIP'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ===================== 5. VOUCHER HUNT PAGE ===================== */
export function VoucherHuntPage() {
  const { data, navigate, refresh, notify } = useStore();
  const [busyCode, setBusyCode] = useState<string | null>(null);

  if (!data) return null;
  const user = data.user;
  const vouchers = data.vouchers || [];

  const handleSave = async (code: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setBusyCode(code);
    try {
      await apiRequest('/api/vouchers/save', { method: 'POST', body: { code } });
      await refresh();
      notify('success', `Đã lưu mã ${code} vào kho Voucher!`);
    } catch (err) {
      notify('error', 'Không thể lưu mã', (err as Error).message);
    } finally {
      setBusyCode(null);
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 lg:px-6 space-y-8 pb-12">
      <div>
        <div className="text-xs font-medium text-[#E5B84B]">Lưu mã 1 chạm · Dùng chung chiết khấu Hạng VIP</div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mt-1">Trung Tâm Săn Voucher Giảm Giá</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {vouchers.map((v) => {
          const saved = Boolean(user?.savedVouchers.includes(v.code));
          const usedPct = Math.min(100, Math.round((v.usedCount / Math.max(1, v.maxUses)) * 100));
          return (
            <div
              key={v.id}
              className="rounded-2xl glass-panel border border-white/10 p-6 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-mono text-xl font-bold text-[#FFE7A8] flex items-center gap-2">
                    <Tag className="w-5 h-5 text-[#E5B84B]" />
                    <span>{v.code}</span>
                  </div>
                  <h2 className="font-display font-bold text-lg text-white mt-1.5">{v.title}</h2>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">{v.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-2xl font-extrabold text-[#E5B84B]">
                    {v.discountType === 'percent' ? `-${v.value}%` : `-${(v.value / 1000).toLocaleString('vi-VN')}K`}
                  </div>
                  <div className="text-[11px] text-slate-400">Đơn từ {formatVnd(v.minOrder)}</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Đã dùng {v.usedCount}/{v.maxUses} lượt</span>
                  <span>Hạn: {new Date(v.expiresAt).toLocaleDateString('vi-VN')}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full bg-[#E5B84B]" style={{ width: `${usedPct}%` }} />
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={saved || busyCode === v.code}
                  onClick={() => handleSave(v.code)}
                  className={`flex-1 py-2.5 rounded-xl font-bold text-xs cursor-pointer transition-colors ${
                    saved
                      ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-400'
                      : 'btn-shimmer bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10]'
                  }`}
                >
                  {saved ? 'Đã Lưu Trong Kho' : busyCode === v.code ? 'Đang lưu...' : 'Lưu Mã 1 Chạm'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await copyToClipboard(v.code);
                    notify('success', `Đã sao chép mã ${v.code}`);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/10 text-xs font-semibold text-white hover:bg-white/12 cursor-pointer"
                >
                  Copy
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { MessageCircle, Phone, Send, Wrench } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { safeHref } from '../lib/api';

function getRemaining(targetIso: string) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const d = Math.floor(diff / 86400_000);
  const h = Math.floor((diff % 86400_000) / 3600_000);
  const m = Math.floor((diff % 3600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1000);
  return { d, h, m, s };
}

export function MaintenanceView() {
  const { data } = useStore();
  const [timeLeft, setTimeLeft] = useState(() =>
    getRemaining(data?.maintenance.estimatedEnd || new Date(Date.now() + 7200_000).toISOString())
  );

  useEffect(() => {
    if (!data?.maintenance.estimatedEnd) return;
    const tick = () => setTimeLeft(getRemaining(data.maintenance.estimatedEnd));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [data?.maintenance.estimatedEnd]);

  if (!data) return null;
  const m = data.maintenance;
  const c = data.contact;

  return (
    <div className="min-h-screen w-full bg-[#090B10] relative overflow-hidden flex items-center justify-center px-4 py-12">
      {/* Subtle architectural dark-gold glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(229,184,75,0.12),transparent_42%),radial-gradient(circle_at_80%_75%,rgba(59,130,246,0.10),transparent_45%)]" />

      <div className="relative z-10 w-full max-w-2xl rounded-2xl glass-panel border border-white/10 p-8 sm:p-10 text-center space-y-7 shadow-2xl">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-[#E5B84B]/15 border border-[#E5B84B]/40 flex items-center justify-center text-[#FFE7A8] shadow-[0_0_40px_rgba(229,184,75,0.25)]">
          <Wrench className="w-8 h-8" />
        </div>

        <div className="space-y-2.5">
          <div className="text-xs font-semibold tracking-widest text-[#E5B84B]">{data.brand.shopName}</div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white">{m.title}</h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl mx-auto">{m.reason}</p>
        </div>

        {/* Countdown Blocks */}
        <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
          {[
            { label: 'Ngày', val: timeLeft.d },
            { label: 'Giờ', val: timeLeft.h },
            { label: 'Phút', val: timeLeft.m },
            { label: 'Giây', val: timeLeft.s },
          ].map((box) => (
            <div key={box.label} className="rounded-xl bg-white/[0.04] border border-white/10 py-3.5 px-2">
              <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#FFE7A8]">
                {String(box.val).padStart(2, '0')}
              </div>
              <div className="text-xs text-slate-400 mt-1">{box.label}</div>
            </div>
          ))}
        </div>

        {/* Progress Bar */}
        <div className="max-w-md mx-auto space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Tiến độ hoàn tất nâng cấp</span>
            <span className="font-mono tabular-nums font-semibold text-[#E5B84B]">{m.progressPercent}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#D4A138] to-[#F5D98A] transition-all duration-500"
              style={{ width: `${m.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Emergency CSKH Contacts (Zero admin hints) */}
        <div className="pt-4 border-t border-white/8 space-y-3">
          <div className="text-xs text-slate-400">Cần hỗ trợ khẩn cấp về đơn hàng? Liên hệ trực tiếp CSKH 24/7:</div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={safeHref(c.zalo)}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300 hover:bg-sky-500/25 text-xs font-semibold flex items-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Zalo CSKH</span>
            </a>
            <a
              href={safeHref(c.messenger)}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2 rounded-lg bg-blue-500/15 border border-blue-400/30 text-blue-300 hover:bg-blue-500/25 text-xs font-semibold flex items-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Messenger</span>
            </a>
            <a
              href={safeHref(c.telegram)}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 hover:bg-cyan-500/25 text-xs font-semibold flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              <span>Telegram</span>
            </a>
            <a
              href={`tel:${c.hotline.replace(/\s+/g, '')}`}
              className="px-4 py-2 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold flex items-center gap-1.5"
            >
              <Phone className="w-4 h-4" />
              <span>{c.hotline}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

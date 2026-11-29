import { useEffect, useState } from 'react';
import { ArrowRight, Clock, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const HIDE_KEY = 'kronos_welcome_hide_until';

export function WelcomePopup() {
  const { data, route, navigate } = useStore();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!data || data.maintenanceOnly || !data.welcomePopup?.enabled || route !== '/') return;
    try {
      const hideUntil = Number(localStorage.getItem(HIDE_KEY) || 0);
      if (Date.now() < hideUntil) return;
    } catch {
      // Ignore storage error
    }
    const t = window.setTimeout(() => setOpen(true), 450);
    return () => window.clearTimeout(t);
  }, [data, route]);

  if (!open || !data?.welcomePopup?.enabled) return null;

  const popup = data.welcomePopup;

  const hideForTwoHours = () => {
    try {
      localStorage.setItem(HIDE_KEY, String(Date.now() + 2 * 3600_000));
    } catch {
      // Ignore
    }
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="relative w-full max-w-lg rounded-2xl glass-panel border border-[#E5B84B]/40 shadow-[0_0_60px_-15px_rgba(229,184,75,0.35)] overflow-hidden">
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Đóng thông báo"
          className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-lg bg-black/60 border border-white/15 flex items-center justify-center text-white hover:border-[#E5B84B] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {popup.image && (
          <div className="relative aspect-[16/9] w-full bg-[#111622]">
            <img
              src={popup.image}
              alt={popup.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#111622] via-black/30 to-transparent" />
            <div className="absolute bottom-3 left-5 right-5">
              <div className="text-xs font-medium text-[#FFE7A8]">{popup.subtitle}</div>
              <h3 className="font-display font-bold text-xl sm:text-2xl text-white mt-0.5">{popup.title}</h3>
            </div>
          </div>
        )}

        <div className="p-5 sm:p-6 space-y-5">
          <p className="text-sm text-slate-300 leading-relaxed">{popup.content}</p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate(popup.ctaRoute || '/vouchers');
              }}
              className="btn-shimmer flex-1 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{popup.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={hideForTwoHours}
              className="px-4 py-2.5 rounded-lg bg-white/[0.06] border border-white/12 text-slate-200 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Tắt trong 2 giờ</span>
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2.5 rounded-lg border border-white/10 text-slate-400 hover:text-white text-xs font-medium cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

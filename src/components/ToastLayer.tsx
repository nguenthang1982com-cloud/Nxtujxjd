import { CheckCircle2, Info, X, XCircle, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatVnd } from '../lib/api';

export function ToastLayer() {
  const { toasts, dismissToast, liveToast, muteLiveToast, data, route } = useStore();

  const showLive =
    liveToast &&
    data &&
    !data.maintenanceOnly &&
    data.system.showLiveToast &&
    !route.startsWith('/admin');

  return (
    <>
      {/* System action toasts (top-right) */}
      <div className="fixed top-20 right-4 z-[90] flex flex-col gap-2.5 w-[340px] max-w-[calc(100vw-2rem)] pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl glass-panel p-3.5 shadow-2xl border flex items-start gap-3 transition-all ${
              t.type === 'success'
                ? 'border-emerald-500/35'
                : t.type === 'error'
                  ? 'border-rose-500/35'
                  : 'border-[#E5B84B]/35'
            }`}
          >
            {t.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : t.type === 'error' ? (
              <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-5 h-5 text-[#E5B84B] shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-white">{t.title}</div>
              {t.description && <div className="text-xs text-slate-300 mt-0.5 leading-relaxed">{t.description}</div>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Đóng thông báo"
              className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Subtle Live Transaction Toast (bottom-left) */}
      {showLive && (
        <div className="fixed bottom-5 left-4 z-40 max-w-[320px] rounded-xl glass-panel border border-[#E5B84B]/25 p-3 shadow-2xl flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#E5B84B]/15 border border-[#E5B84B]/30 flex items-center justify-center shrink-0 text-[#E5B84B]">
            <Zap className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">{liveToast.title}</div>
            <div className="text-xs text-slate-300 truncate">{liveToast.subtitle}</div>
            <div className="font-mono tabular-nums text-xs text-emerald-400 font-semibold mt-0.5">
              {formatVnd(liveToast.amount)}
            </div>
          </div>
          <button
            type="button"
            onClick={muteLiveToast}
            title="Tắt thông báo giao dịch"
            aria-label="Tắt thông báo giao dịch"
            className="text-slate-500 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}

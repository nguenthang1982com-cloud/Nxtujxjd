import { useState } from 'react';
import { AlertTriangle, LayoutDashboard, Power } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';

export function AdminTopBar() {
  const { data, navigate, refresh, notify } = useStore();
  const [busy, setBusy] = useState(false);

  if (!data || data.user?.role !== 'admin' || !data.maintenance.enabled) return null;

  const turnOffMaintenance = async () => {
    setBusy(true);
    try {
      await apiRequest('/api/admin/system', {
        method: 'PUT',
        body: { maintenance: { ...data.maintenance, enabled: false } },
      });
      await refresh();
      notify('success', 'Đã tắt chế độ bảo trì', 'Website đã mở lại cho toàn bộ người dùng.');
    } catch (err) {
      notify('error', 'Không thể tắt bảo trì', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-[70] h-10 bg-amber-500 text-[#090B10] px-4 flex items-center justify-between gap-3 text-xs font-semibold shadow-lg">
      <div className="flex items-center gap-2 min-w-0 truncate">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span className="truncate">
          Hệ thống đang ở chế độ BẢO TRÌ (Người dùng không thể truy cập) – Bạn đang thao tác với quyền Admin
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={busy}
          onClick={turnOffMaintenance}
          className="px-2.5 py-1 rounded bg-[#090B10] text-amber-300 hover:bg-[#171C28] flex items-center gap-1 cursor-pointer disabled:opacity-50"
        >
          <Power className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Tắt Bảo Trì</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/admin/dashboard')}
          className="px-2.5 py-1 rounded bg-white/90 text-[#090B10] hover:bg-white flex items-center gap-1 cursor-pointer"
        >
          <LayoutDashboard className="w-3.5 h-3.5" />
          <span>Admin Panel</span>
        </button>
      </div>
    </div>
  );
}

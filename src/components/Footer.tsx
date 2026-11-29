import { Clock, Phone, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { data, navigate } = useStore();
  if (!data) return null;

  return (
    <footer className="mt-20 border-t border-white/8 bg-[#07090E]">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#F3CF6E] to-[#B88628] text-[#090B10] font-display font-extrabold flex items-center justify-center">
              {(data.brand.logoText || 'K')[0]}
            </span>
            <span className="font-display font-bold text-lg text-white">{data.brand.shopName}</span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">{data.brand.footerDescription}</p>
        </div>

        <div className="space-y-3">
          <h4 className="font-display font-semibold text-sm text-white">Cam Kết Bảo Hành</h4>
          <p className="text-sm text-slate-400 leading-relaxed flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#E5B84B] shrink-0 mt-0.5" />
            <span>{data.brand.warrantyCommitment}</span>
          </p>
          <div className="text-sm text-slate-400 flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-500 shrink-0" />
            <span>{data.contact.workingHours}</span>
          </div>
          <div className="text-sm text-slate-300 font-mono flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#E5B84B] shrink-0" />
            <span>Hotline: {data.contact.hotline}</span>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-display font-semibold text-sm text-white">Danh Mục Dịch Vụ</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            {[
              { label: 'Kho Tài Khoản Game VIP', path: '/accounts' },
              { label: 'Dịch Vụ Cày Thuê Chuyên Nghiệp', path: '/boosting' },
              { label: 'Nạp Game & Kho Key Giao 0 Giây', path: '/topup-game' },
              { label: 'Vòng Quay & Rương Kho Báu', path: '/minigame' },
            ].map((item) => (
              <li key={item.path}>
                <button
                  type="button"
                  onClick={() => navigate(item.path)}
                  className="hover:text-[#FFE7A8] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-display font-semibold text-sm text-white">Hỗ Trợ & Chính Sách</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            {[
              { label: 'Hướng Dẫn & Bảo Hành 1 Đổi 1', path: '/support' },
              { label: 'Nạp Thẻ & Chuyển Khoản VietQR', path: '/topup' },
              { label: 'Chương Trình Tiếp Thị Liên Kết', path: '/affiliate' },
              { label: 'Điểm Danh Hằng Ngày & Săn Voucher', path: '/checkin' },
            ].map((item) => (
              <li key={item.path}>
                <button
                  type="button"
                  onClick={() => navigate(item.path)}
                  className="hover:text-[#FFE7A8] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/6 py-5 px-4 lg:px-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {data.brand.shopName}. Bảo lưu mọi quyền. Hệ thống giao dịch tự động 24/7.
      </div>
    </footer>
  );
}

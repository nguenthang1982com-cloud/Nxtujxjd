import { useState } from 'react';
import { Headset, MessageCircle, Phone, Send, ShieldAlert, Users, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { safeHref } from '../lib/api';

export function FloatingContact() {
  const { data, navigate, route } = useStore();
  const [open, setOpen] = useState(false);

  if (!data || route.startsWith('/admin')) return null;
  const c = data.contact;

  const channels = [
    {
      id: 'ticket',
      label: 'Tạo Phiếu Bảo Hành Nhanh',
      color: 'bg-[#E5B84B] text-[#090B10]',
      icon: ShieldAlert,
      action: () => {
        setOpen(false);
        navigate('/support');
      },
    },
    {
      id: 'messenger',
      label: 'Facebook Messenger',
      color: 'bg-blue-600 text-white',
      icon: MessageCircle,
      href: safeHref(c.messenger),
    },
    {
      id: 'zalo',
      label: 'Hỗ Trợ Zalo 24/7',
      color: 'bg-sky-500 text-white',
      icon: MessageCircle,
      href: safeHref(c.zalo),
    },
    {
      id: 'discord',
      label: 'Cộng Đồng Discord',
      color: 'bg-indigo-600 text-white',
      icon: Users,
      href: safeHref(c.discord),
    },
    {
      id: 'telegram',
      label: 'Telegram CSKH',
      color: 'bg-cyan-600 text-white',
      icon: Send,
      href: safeHref(c.telegram),
    },
    {
      id: 'hotline',
      label: `Hotline: ${c.hotline}`,
      color: 'bg-emerald-600 text-white',
      icon: Phone,
      href: `tel:${c.hotline.replace(/\s+/g, '')}`,
    },
  ];

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2.5">
      {/* Expanded channels */}
      <div
        className={`flex flex-col items-end gap-2 transition-all duration-200 origin-bottom ${
          open ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {channels.map((ch) => {
          const Icon = ch.icon;
          const rowContent = (
            <div className="group flex items-center gap-2.5">
              <span className="px-3 py-1.5 rounded-lg glass-panel border border-white/12 text-xs font-medium text-white shadow-xl whitespace-nowrap">
                {ch.label}
              </span>
              <span
                className={`w-11 h-11 rounded-full ${ch.color} shadow-lg flex items-center justify-center transition-transform duration-150 group-hover:scale-105`}
              >
                <Icon className="w-5 h-5" />
              </span>
            </div>
          );

          if (ch.action) {
            return (
              <button
                key={ch.id}
                type="button"
                onClick={ch.action}
                className="cursor-pointer"
              >
                {rowContent}
              </button>
            );
          }

          return (
            <a
              key={ch.id}
              href={ch.href}
              target={ch.href?.startsWith('tel:') ? undefined : '_blank'}
              rel="noreferrer"
              className="cursor-pointer"
            >
              {rowContent}
            </a>
          );
        })}
      </div>

      {/* Main Circular Trigger */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Đóng kênh liên hệ' : 'Mở kênh liên hệ hỗ trợ'}
        className="relative w-14 h-14 rounded-full bg-gradient-to-br from-[#F3CF6E] to-[#C6922E] text-[#090B10] shadow-[0_8px_30px_rgba(229,184,75,0.4)] flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105"
      >
        {!open && (
          <span className="contact-ring absolute inset-0 rounded-full border-2 border-[#E5B84B] pointer-events-none" />
        )}
        <span className={`transition-transform duration-200 ${open ? 'rotate-90' : 'rotate-0'}`}>
          {open ? <X className="w-6 h-6" /> : <Headset className="w-6 h-6" />}
        </span>
      </button>
    </div>
  );
}

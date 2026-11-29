import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import type { UserPublic } from '../types';

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: 'bg-white/10' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 25, label: 'Yếu', color: 'bg-rose-500' };
  if (score === 2) return { score: 50, label: 'Trung bình', color: 'bg-amber-500' };
  if (score === 3) return { score: 75, label: 'Khá mạnh', color: 'bg-sky-500' };
  return { score: 100, label: 'Rất mạnh', color: 'bg-emerald-500' };
}

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { navigate, loginSuccess, notify, data } = useStore();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const refCode = useMemo(() => {
    const hash = window.location.hash;
    const idx = hash.indexOf('?');
    if (idx === -1) return '';
    return new URLSearchParams(hash.slice(idx + 1)).get('ref') || '';
  }, []);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (!/^[a-zA-Z0-9_]{4,24}$/.test(username.trim())) {
        setError('Tên đăng nhập gồm 4–24 ký tự (chữ, số, dấu gạch dưới).');
        return;
      }
      if (password.length < 6) {
        setError('Mật khẩu cần tối thiểu 6 ký tự.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Mật khẩu nhập lại không khớp.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { username, password, remember }
          : { username, email, phone, password, ref: refCode };

      const res = await apiRequest<{ token: string; user: UserPublic }>(endpoint, {
        method: 'POST',
        body,
      });
      await loginSuccess(res.token);
      notify(
        'success',
        mode === 'login' ? `Chào mừng trở lại, ${res.user.username}!` : 'Đăng ký tài khoản thành công!',
        mode === 'register' ? 'Bạn nhận được 1 Lượt quay miễn phí & Voucher VIP50K.' : undefined
      );
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(229,184,75,0.12),transparent_42%),radial-gradient(circle_at_75%_80%,rgba(59,130,246,0.09),transparent_45%)]" />

      <div className="relative z-10 w-full max-w-md rounded-2xl glass-panel border border-white/12 p-7 sm:p-8 shadow-2xl">
        <div className="text-center mb-6">
          <div className="mx-auto w-12 h-12 rounded-xl bg-gradient-to-br from-[#F3CF6E] to-[#B88628] text-[#090B10] font-display font-extrabold text-xl flex items-center justify-center mb-3">
            {(data?.brand.logoText || 'K')[0]}
          </div>
          <h1 className="font-display font-bold text-2xl text-white">
            {mode === 'login' ? 'Đăng Nhập Tài Khoản' : 'Tạo Tài Khoản Thành Viên'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {mode === 'login'
              ? 'Truy cập kho Acc đã mua, số dư ví và tiến độ dịch vụ.'
              : 'Đăng ký nhanh 10 giây — nhận ngay Voucher 50K & 1 Lượt Quay.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/35 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Tên đăng nhập</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập..."
                className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E5B84B]"
              />
            </div>
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@cuaban.com"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E5B84B]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Số điện thoại / Zalo</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09xxxxxxxx"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E5B84B]"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Mật khẩu</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu..."
                className="w-full h-11 pl-10 pr-10 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E5B84B]"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                aria-label="Ẩn/hiện mật khẩu"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {mode === 'register' && password.length > 0 && (
              <div className="mt-2 space-y-1">
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div className={`h-full transition-all ${strength.color}`} style={{ width: `${strength.score}%` }} />
                </div>
                <div className="text-[11px] text-slate-400">
                  Độ mạnh mật khẩu: <span className="text-white font-medium">{strength.label}</span>
                </div>
              </div>
            )}
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Nhập lại mật khẩu</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Xác nhận mật khẩu..."
                  className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E5B84B]"
                />
              </div>
            </div>
          )}

          {mode === 'login' && (
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="rounded border-white/20 bg-white/5 accent-[#E5B84B]"
              />
              <span>Ghi nhớ phiên đăng nhập</span>
            </label>
          )}

          {mode === 'register' && refCode && (
            <div className="text-xs text-emerald-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Mã giới thiệu áp dụng: {refCode}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-shimmer w-full h-11 rounded-xl bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-bold text-sm cursor-pointer disabled:opacity-50"
          >
            {submitting
              ? 'Đang xử lý...'
              : mode === 'login'
                ? 'Đăng Nhập Ngay'
                : 'Hoàn Tất Đăng Ký'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/8 text-center text-sm text-slate-400">
          {mode === 'login' ? (
            <>
              Chưa có tài khoản?{' '}
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="text-[#FFE7A8] font-semibold hover:underline cursor-pointer"
              >
                Đăng ký miễn phí
              </button>
            </>
          ) : (
            <>
              Đã có tài khoản?{' '}
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-[#FFE7A8] font-semibold hover:underline cursor-pointer"
              >
                Đăng nhập ngay
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

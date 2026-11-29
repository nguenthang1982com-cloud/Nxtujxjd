import React, { useState } from 'react';
import { Eye, EyeOff, Lock, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import type { UserPublic } from '../types';

export function StealthAdminModal() {
  const { stealthAdminOpen, setStealthAdminOpen, loginSuccess, navigate, notify } = useStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  if (!stealthAdminOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: UserPublic }>('/api/auth/login', {
        method: 'POST',
        body: { username, password, remember: true },
      });
      await loginSuccess(res.token);
      setStealthAdminOpen(false);
      setUsername('');
      setPassword('');
      if (res.user.role === 'admin') {
        notify('success', 'Xác thực thành công');
        navigate('/admin/dashboard');
      } else {
        navigate('/');
      }
    } catch (err) {
      setErrMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl glass-panel border border-[#E5B84B]/35 p-6 sm:p-7 relative shadow-2xl">
        <button
          type="button"
          onClick={() => {
            setStealthAdminOpen(false);
            if (window.location.hash === '#/portal-x-admin') navigate('/');
          }}
          aria-label="Đóng"
          className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#E5B84B]/15 border border-[#E5B84B]/35 flex items-center justify-center text-[#FFE7A8]">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg text-white">Xác Thực Cổng Nội Bộ</h2>
            <p className="text-xs text-slate-400">Đăng nhập tài khoản quản trị hệ thống</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errMsg && (
            <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
              {errMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Tên đăng nhập</label>
            <input
              type="text"
              required
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E5B84B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Mật khẩu</label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 pl-3.5 pr-10 rounded-lg bg-white/[0.05] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E5B84B]"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn-shimmer w-full h-11 rounded-lg bg-gradient-to-r from-[#F3CF6E] to-[#D4A138] text-[#090B10] font-semibold text-sm cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Đang xác thực...' : 'Tiếp Tục'}
          </button>
        </form>
      </div>
    </div>
  );
}

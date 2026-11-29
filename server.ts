import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type {
  BankAccountConfig,
  GameAccountRecord,
  ServiceOrder,
  ServicePackageRecord,
  SupportTicket,
  UserRecord,
  VoucherRecord,
} from './src/types.ts';
import { hashPassword, verifyPassword, type DatabaseState } from './server/seed.ts';
import { store } from './server/store.ts';

dotenv.config();

const PORT = 3000;
const COOKIE_NAME = 'kronos_sid';

declare global {
  namespace Express {
    interface Request {
      authUser?: UserRecord | null;
      authToken?: string | null;
    }
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

function extractToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[COOKIE_NAME] || null;
}

function isSafeUrl(url: unknown): boolean {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return ['https:', 'http:', 'tel:', 'mailto:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function attachAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  req.authToken = token;
  req.authUser = store.getSessionUser(token);
  next();
}

function requireCsrfOnMutation(req: Request, res: Response, next: NextFunction): void {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
    if (!hasBearer && !hasCustomHeader) {
      res.status(403).json({ error: 'Yêu cầu không hợp lệ.' });
      return;
    }
  }
  next();
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
    return;
  }
  if (store.getState().maintenance.enabled && req.authUser.role !== 'admin') {
    res.status(503).json({ error: 'Hệ thống đang bảo trì.' });
    return;
  }
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(404).json({ error: 'Không tìm thấy tài nguyên.' });
    return;
  }
  next();
}

function setSessionCookie(res: Response, token: string, remember: boolean): void {
  const maxAge = remember ? 30 * 86400 : 12 * 3600;
  const cookieParts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=None',
    'Secure',
    'Partitioned',
    `Max-Age=${maxAge}`,
  ];
  res.setHeader('Set-Cookie', cookieParts.join('; '));
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=None; Secure; Partitioned; Max-Age=0`
  );
}

function applyVoucherAndVip(
  basePrice: number,
  user: UserRecord,
  voucherCode?: string
): { finalPrice: number; vipDiscount: number; voucherDiscount: number; usedVoucher?: VoucherRecord } {
  const vipPct = store.getVipDiscountPercent(user.vipLevel);
  const vipDiscount = Math.floor((basePrice * vipPct) / 100);
  let voucherDiscount = 0;
  let usedVoucher: VoucherRecord | undefined;

  if (voucherCode && voucherCode.trim()) {
    const code = voucherCode.trim().toUpperCase();
    const v = store.getState().vouchers.find(
      (item) =>
        item.code.toUpperCase() === code &&
        item.active &&
        item.usedCount < item.maxUses &&
        new Date(item.expiresAt).getTime() > Date.now()
    );
    if (!v) {
      throw new Error('Mã giảm giá không hợp lệ hoặc đã hết hạn.');
    }
    if (basePrice < v.minOrder) {
      throw new Error(`Mã ${v.code} yêu cầu đơn tối thiểu ${v.minOrder.toLocaleString('vi-VN')}đ.`);
    }
    voucherDiscount =
      v.discountType === 'percent' ? Math.floor((basePrice * v.value) / 100) : Math.min(v.value, basePrice);
    usedVoucher = v;
  }

  const finalPrice = Math.max(0, basePrice - vipDiscount - voucherDiscount);
  return { finalPrice, vipDiscount, voucherDiscount, usedVoucher };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));
  app.use(attachAuth);
  app.use('/api', requireCsrfOnMutation);

  // Realtime SSE stream
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    res.write(`data: ${JSON.stringify({ type: 'connected', version: store.getState().version })}\n\n`);

    const unsub = store.subscribe((ev) => {
      res.write(`data: ${JSON.stringify(ev)}\n\n`);
    });
    const heartbeat = setInterval(() => {
      res.write(': ping\n\n');
    }, 25_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      unsub();
    });
  });

  // Public + Authenticated Bootstrap
  app.get('/api/bootstrap', (req, res) => {
    res.json(store.buildBootstrap(req.authUser || null));
  });

  // Auth: Register
  app.post('/api/auth/register', (req, res) => {
    const db = store.getState();
    if (db.maintenance.enabled) {
      res.status(503).json({ error: 'Hệ thống đang bảo trì.' });
      return;
    }
    const { username, email, phone, password, ref } = req.body || {};
    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();
    const rawPass = String(password || '');

    if (!/^[a-z0-9_]{4,24}$/.test(cleanUser)) {
      res.status(400).json({ error: 'Tên đăng nhập gồm 4–24 ký tự (chữ thường, số, dấu gạch dưới).' });
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Địa chỉ email không hợp lệ.' });
      return;
    }
    if (rawPass.length < 6) {
      res.status(400).json({ error: 'Mật khẩu cần tối thiểu 6 ký tự.' });
      return;
    }
    if (db.users.some((u) => u.username.toLowerCase() === cleanUser)) {
      res.status(409).json({ error: 'Tên đăng nhập đã được sử dụng.' });
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      res.status(409).json({ error: 'Email đã được đăng ký trước đó.' });
      return;
    }

    let referredBy: string | undefined;
    if (ref && typeof ref === 'string') {
      const refUser = db.users.find((u) => u.username.toLowerCase() === ref.trim().toLowerCase());
      if (refUser) {
        referredBy = refUser.username;
        refUser.invitedCount += 1;
      }
    }

    const newUser: UserRecord = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      username: cleanUser,
      email: cleanEmail,
      phone: cleanPhone,
      avatar: cleanUser.slice(0, 2).toUpperCase(),
      role: 'user',
      balance: 0,
      coins: 100,
      freeSpins: 1,
      totalDeposited: 0,
      weeklyDeposited: 0,
      monthlyDeposited: 0,
      vipLevel: 0,
      affiliateRate: db.system.defaultAffiliateRate,
      referredBy,
      affiliateEarnings: 0,
      invitedCount: 0,
      locked: false,
      savedVouchers: ['VIP50K'],
      checkInStreak: 0,
      lastCheckInDate: null,
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(rawPass),
      notifications: [
        {
          id: `ntf_${crypto.randomBytes(5).toString('hex')}`,
          title: 'Chào mừng thành viên mới!',
          message: 'Bạn nhận được 1 Lượt quay miễn phí và Voucher giảm 50.000đ (VIP50K).',
          type: 'system',
          read: false,
          createdAt: new Date().toISOString(),
        },
      ],
    };

    db.users.push(newUser);
    store.commit();
    const session = store.createSession(newUser.id, true);
    setSessionCookie(res, session.token, true);
    res.status(201).json({ token: session.token, user: store.sanitizeUser(newUser) });
  });

  // Auth: Login (supports regular users & stealth root admin)
  app.post('/api/auth/login', (req, res) => {
    const db = store.getState();
    const { username, password, remember } = req.body || {};
    const cleanUser = String(username || '').trim().toLowerCase();
    const rawPass = String(password || '');

    const user = db.users.find((u) => u.username.toLowerCase() === cleanUser);
    if (!user || !verifyPassword(rawPass, user.passwordHash)) {
      res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
      return;
    }
    if (user.locked) {
      res.status(403).json({ error: 'Tài khoản của bạn hiện đang bị tạm khóa.' });
      return;
    }
    if (db.maintenance.enabled && user.role !== 'admin') {
      res.status(503).json({ error: 'Hệ thống đang bảo trì. Vui lòng quay lại sau.' });
      return;
    }

    const session = store.createSession(user.id, Boolean(remember));
    if (remember) {
      setSessionCookie(res, session.token, true);
    } else {
      setSessionCookie(res, session.token, false);
    }
    res.json({ token: session.token, user: store.sanitizeUser(user) });
  });

  // Auth: Logout
  app.post('/api/auth/logout', (req, res) => {
    store.revokeSession(req.authToken);
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // Auth: Change password
  app.post('/api/auth/change-password', requireAuth, (req, res) => {
    const user = req.authUser!;
    const { currentPassword, newPassword } = req.body || {};
    if (!verifyPassword(String(currentPassword || ''), user.passwordHash)) {
      res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
      return;
    }
    if (String(newPassword || '').length < 6) {
      res.status(400).json({ error: 'Mật khẩu mới cần tối thiểu 6 ký tự.' });
      return;
    }
    user.passwordHash = hashPassword(String(newPassword));
    store.commit();
    res.json({ ok: true });
  });

  // Buy Game Account directly (Zero form!)
  app.post('/api/accounts/:id/buy', requireAuth, (req, res) => {
    const idemKey = req.headers['x-idempotency-key'] as string | undefined;
    const cached = store.checkIdempotency(idemKey);
    if (cached) {
      res.status(cached.status).json(cached.response);
      return;
    }

    const db = store.getState();
    const user = req.authUser!;
    const acc = db.accounts.find((a) => a.id === req.params.id);
    if (!acc || acc.status !== 'available') {
      res.status(409).json({ error: 'Tài khoản này đã được bán hoặc không còn khả dụng.' });
      return;
    }

    let pricing;
    try {
      pricing = applyVoucherAndVip(acc.price, user, req.body?.voucherCode);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
      return;
    }

    if (user.balance < pricing.finalPrice) {
      res.status(400).json({ error: 'Số dư ví không đủ. Vui lòng nạp thêm tiền.' });
      return;
    }

    user.balance -= pricing.finalPrice;
    if (pricing.usedVoucher) {
      pricing.usedVoucher.usedCount += 1;
    }
    if (acc.segment === 'random' && acc.flashStockLeft && acc.flashStockLeft > 1) {
      acc.flashStockLeft -= 1;
    } else {
      acc.status = 'sold';
      acc.soldToUserId = user.id;
      acc.soldAt = new Date().toISOString();
    }

    const purchased = {
      id: `pur_${crypto.randomBytes(6).toString('hex')}`,
      accountId: acc.id,
      code: acc.code,
      title: acc.title,
      game: acc.game,
      pricePaid: pricing.finalPrice,
      buyerId: user.id,
      buyerUsername: user.username,
      credentials: { ...acc.credentials },
      purchasedAt: new Date().toISOString(),
    };

    db.purchasedAccounts.unshift(purchased);
    store.addBalanceLog(user, -pricing.finalPrice, `Mua tài khoản ${acc.code} (${acc.game})`);
    store.pushNotification(
      user,
      `Mua thành công ${acc.code}`,
      `Tài khoản ${acc.code} đã được bàn giao trong mục Acc Đã Mua.`,
      'order'
    );
    store.pushLiveOrder(user.username, `Vừa mua Acc ${acc.code} (${acc.game})`, pricing.finalPrice);
    store.commit();

    const payload = { purchased, balance: user.balance };
    store.saveIdempotency(idemKey, 200, payload);
    res.json(payload);
  });

  // Place Service Order (Boosting / Top-up / Instant 0s Key)
  app.post('/api/orders/service', requireAuth, (req, res) => {
    const idemKey = req.headers['x-idempotency-key'] as string | undefined;
    const cached = store.checkIdempotency(idemKey);
    if (cached) {
      res.status(cached.status).json(cached.response);
      return;
    }

    const db = store.getState();
    const user = req.authUser!;
    const { serviceId, formData, voucherCode } = req.body || {};
    const service = db.services.find((s) => s.id === serviceId && s.active);
    if (!service) {
      res.status(404).json({ error: 'Dịch vụ không tồn tại hoặc đang tạm ngưng.' });
      return;
    }

    if (service.kind === 'key' && service.keyStock.length === 0) {
      res.status(409).json({ error: 'Kho Key cho gói này hiện đang hết hàng.' });
      return;
    }

    const selectedAddonIds: string[] = Array.isArray(formData?.addons) ? formData.addons : [];
    const matchedAddons = service.addons.filter((a) => selectedAddonIds.includes(a.id));
    const addonsTotal = matchedAddons.reduce((sum, a) => sum + a.price, 0);
    const basePrice = service.price + addonsTotal;

    if (service.kind !== 'key') {
      if (!String(formData?.accountOrUid || '').trim()) {
        res.status(400).json({ error: 'Vui lòng nhập Tài khoản hoặc UID/OpenID.' });
        return;
      }
      if (service.requiresPassword && !String(formData?.password || '').trim()) {
        res.status(400).json({ error: 'Vui lòng nhập mật khẩu đăng nhập cho dịch vụ này.' });
        return;
      }
      if (!String(formData?.contactZalo || '').trim()) {
        res.status(400).json({ error: 'Vui lòng nhập SĐT / Zalo liên hệ.' });
        return;
      }
    }

    let pricing;
    try {
      pricing = applyVoucherAndVip(basePrice, user, voucherCode);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
      return;
    }

    if (user.balance < pricing.finalPrice) {
      res.status(400).json({ error: 'Số dư ví không đủ. Vui lòng nạp thêm tiền.' });
      return;
    }

    user.balance -= pricing.finalPrice;
    if (pricing.usedVoucher) pricing.usedVoucher.usedCount += 1;

    let deliveredKey: string | undefined;
    let status: ServiceOrder['status'] = 'pending';
    let progress = 5;

    if (service.kind === 'key') {
      deliveredKey = service.keyStock.shift();
      status = 'completed';
      progress = 100;
    }

    const order: ServiceOrder = {
      id: `ord_${crypto.randomBytes(6).toString('hex')}`,
      orderCode: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: user.id,
      username: user.username,
      serviceId: service.id,
      serviceTitle: service.title,
      serviceKind: service.kind,
      game: service.game,
      priceOriginal: basePrice,
      discountTotal: pricing.vipDiscount + pricing.voucherDiscount,
      pricePaid: pricing.finalPrice,
      status,
      progress,
      estimatedTime: service.estimatedTime,
      formData: {
        accountOrUid: String(formData?.accountOrUid || user.username).trim(),
        password: service.requiresPassword ? String(formData?.password || '').trim() : undefined,
        server: String(formData?.server || '').trim() || undefined,
        loginPortal: String(formData?.loginPortal || '').trim() || undefined,
        twoFactorCode: String(formData?.twoFactorCode || '').trim() || undefined,
        contactZalo: String(formData?.contactZalo || user.phone || 'Chưa cung cấp').trim(),
        note: String(formData?.note || '').trim() || undefined,
        addons: matchedAddons.map((a) => a.label),
      },
      deliveredKey,
      boosterNote: deliveredKey ? 'Hệ thống đã xuất mã Key bản quyền tự động 0 giây.' : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    db.orders.unshift(order);
    store.addBalanceLog(user, -pricing.finalPrice, `Đặt đơn ${order.orderCode}: ${service.title}`);
    store.pushNotification(
      user,
      deliveredKey ? `Nhận mã Key ngay (${order.orderCode})` : `Đã tiếp nhận đơn ${order.orderCode}`,
      deliveredKey ? `Mã kích hoạt của bạn: ${deliveredKey}` : `Đơn ${service.title} đang chờ đội ngũ xử lý.`,
      'order'
    );
    store.pushLiveOrder(
      user.username,
      deliveredKey ? `Vừa nhận Key tự động: ${service.game}` : `Vừa đặt ${service.zone}: ${service.game}`,
      pricing.finalPrice
    );
    store.commit();

    const payload = { order, balance: user.balance };
    store.saveIdempotency(idemKey, 200, payload);
    res.json(payload);
  });

  // Deposit: Scratch Card
  app.post('/api/deposits/card', requireAuth, (req, res) => {
    const idemKey = req.headers['x-idempotency-key'] as string | undefined;
    const cached = store.checkIdempotency(idemKey);
    if (cached) {
      res.status(cached.status).json(cached.response);
      return;
    }

    const db = store.getState();
    const user = req.authUser!;
    const { telco, amount, serial, pin } = req.body || {};
    const rate = db.telcoRates.find((t) => t.telco === telco && t.active);
    const numAmount = Number(amount);
    const cleanSerial = String(serial || '').trim();
    const cleanPin = String(pin || '').trim();

    if (!rate) {
      res.status(400).json({ error: 'Nhà mạng không hợp lệ hoặc đang bảo trì.' });
      return;
    }
    if (![10_000, 20_000, 30_000, 50_000, 100_000, 200_000, 300_000, 500_000, 1_000_000].includes(numAmount)) {
      res.status(400).json({ error: 'Mệnh giá thẻ không hợp lệ.' });
      return;
    }
    if (!/^[A-Za-z0-9]{8,20}$/.test(cleanSerial) || !/^[A-Za-z0-9]{8,20}$/.test(cleanPin)) {
      res.status(400).json({ error: 'Số Seri và Mã Thẻ cần dài 8–20 ký tự chữ/số.' });
      return;
    }

    const receivedAmount = Math.floor((numAmount * (100 - rate.discountPercent)) / 100);
    const pinMasked = `${cleanPin.slice(0, 4)}${'•'.repeat(Math.max(4, cleanPin.length - 7))}${cleanPin.slice(-3)}`;

    const deposit = {
      id: `dep_${crypto.randomBytes(6).toString('hex')}`,
      userId: user.id,
      username: user.username,
      method: 'card' as const,
      provider: rate.telco,
      amount: numAmount,
      receivedAmount,
      serial: cleanSerial,
      pinMasked,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };

    db.deposits.unshift(deposit);
    store.pushNotification(
      user,
      `Đã gửi thẻ ${rate.telco} ${numAmount.toLocaleString('vi-VN')}đ`,
      `Thẻ đang chờ hệ thống duyệt. Thực nhận dự kiến: ${receivedAmount.toLocaleString('vi-VN')}đ.`,
      'deposit'
    );
    store.commit();

    const payload = { deposit };
    store.saveIdempotency(idemKey, 200, payload);
    res.json(payload);
  });

  // Deposit: Bank VietQR Transfer Claim
  app.post('/api/deposits/bank-claim', requireAuth, (req, res) => {
    const idemKey = req.headers['x-idempotency-key'] as string | undefined;
    const cached = store.checkIdempotency(idemKey);
    if (cached) {
      res.status(cached.status).json(cached.response);
      return;
    }

    const db = store.getState();
    const user = req.authUser!;
    const { bankId, amount } = req.body || {};
    const bank = db.banks.find((b) => b.id === bankId && b.active);
    const numAmount = Number(amount);

    if (!bank) {
      res.status(400).json({ error: 'Ngân hàng không hợp lệ.' });
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount < 10_000 || numAmount > 200_000_000) {
      res.status(400).json({ error: 'Số tiền chuyển khoản tối thiểu 10.000đ.' });
      return;
    }

    const deposit = {
      id: `dep_${crypto.randomBytes(6).toString('hex')}`,
      userId: user.id,
      username: user.username,
      method: 'bank' as const,
      provider: bank.bankName,
      amount: numAmount,
      receivedAmount: numAmount,
      transferContent: `${bank.transferPrefix} ${user.username}`,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };

    db.deposits.unshift(deposit);
    store.pushNotification(
      user,
      `Đã ghi nhận lệnh nạp ${bank.bankName}`,
      `Lệnh nạp ${numAmount.toLocaleString('vi-VN')}đ (Nội dung: ${deposit.transferContent}) đang đối soát tự động.`,
      'deposit'
    );
    store.commit();

    const payload = { deposit };
    store.saveIdempotency(idemKey, 200, payload);
    res.json(payload);
  });

  // Daily Check-in 7-day streak
  app.post('/api/checkin/claim', requireAuth, (req, res) => {
    const db = store.getState();
    const user = req.authUser!;
    const today = new Date().toISOString().slice(0, 10);

    if (user.lastCheckInDate === today) {
      res.status(400).json({ error: 'Bạn đã điểm danh hôm nay rồi. Quay lại vào ngày mai nhé!' });
      return;
    }

    const nextDay = (user.checkInStreak % 7) + 1;
    const reward = db.checkInRewards.find((r) => r.day === nextDay) || db.checkInRewards[0];
    user.checkInStreak = nextDay;
    user.lastCheckInDate = today;

    let message = '';
    if (reward.rewardType === 'coins') {
      user.coins += reward.amount;
      message = `Nhận thành công +${reward.amount} Xu thưởng điểm danh Ngày ${nextDay}!`;
    } else if (reward.rewardType === 'free_spin') {
      user.freeSpins += reward.amount;
      message = `Nhận thành công +${reward.amount} Lượt quay miễn phí Ngày ${nextDay}!`;
    } else if (reward.rewardType === 'balance') {
      user.balance += reward.amount;
      store.addBalanceLog(user, reward.amount, `Thưởng hoàn thành chuỗi điểm danh 7 ngày`);
      message = `Hoàn thành chuỗi 7 ngày! Cộng ngay +${reward.amount.toLocaleString('vi-VN')}đ vào ví!`;
    } else if (reward.rewardType === 'voucher' && reward.voucherCode) {
      if (!user.savedVouchers.includes(reward.voucherCode)) {
        user.savedVouchers.push(reward.voucherCode);
      }
      message = `Đã lưu Voucher ${reward.voucherCode} vào kho ưu đãi của bạn!`;
    }

    store.pushNotification(user, `Điểm danh Ngày ${nextDay}`, message, 'system');
    store.commit();
    res.json({ reward, message, user: store.sanitizeUser(user) });
  });

  // Save public Voucher
  app.post('/api/vouchers/save', requireAuth, (req, res) => {
    const db = store.getState();
    const user = req.authUser!;
    const code = String(req.body?.code || '').trim().toUpperCase();
    const v = db.vouchers.find((item) => item.code.toUpperCase() === code && item.active);
    if (!v) {
      res.status(404).json({ error: 'Mã giảm giá không tồn tại.' });
      return;
    }
    if (!user.savedVouchers.includes(v.code)) {
      user.savedVouchers.push(v.code);
      store.commit();
    }
    res.json({ savedVouchers: user.savedVouchers });
  });

  // Mini-game Lucky Wheel / Chest Spin
  app.post('/api/wheel/spin', requireAuth, (req, res) => {
    const idemKey = req.headers['x-idempotency-key'] as string | undefined;
    const cached = store.checkIdempotency(idemKey);
    if (cached) {
      res.status(cached.status).json(cached.response);
      return;
    }

    const db = store.getState();
    const user = req.authUser!;
    const mode = req.body?.mode === 'chest' ? 'Mở Rương Kho Báu' : req.body?.mode === 'card' ? 'Lật Thẻ Nhân Phẩm' : 'Vòng Quay Siêu Cấp';

    let usedFreeSpin = false;
    if (user.freeSpins > 0) {
      user.freeSpins -= 1;
      usedFreeSpin = true;
    } else {
      const cost = db.system.wheelSpinCost;
      if (user.balance < cost) {
        res.status(400).json({ error: `Số dư không đủ (${cost.toLocaleString('vi-VN')}đ/lượt).` });
        return;
      }
      user.balance -= cost;
      store.addBalanceLog(user, -cost, `Tham gia ${mode}`);
    }

    const prizes = db.wheelPrizes;
    const totalWeight = prizes.reduce((s, p) => s + Math.max(1, p.weight), 0);
    let roll = Math.random() * totalWeight;
    let prizeIndex = 0;
    for (let i = 0; i < prizes.length; i++) {
      roll -= Math.max(1, prizes[i].weight);
      if (roll <= 0) {
        prizeIndex = i;
        break;
      }
    }
    const prize = prizes[prizeIndex];

    if (prize.type === 'balance') {
      user.balance += prize.value;
      store.addBalanceLog(user, prize.value, `Trúng thưởng ${prize.label} (${mode})`);
    } else if (prize.type === 'coins') {
      user.coins += prize.value;
    } else if (prize.type === 'voucher' && prize.voucherCode) {
      if (!user.savedVouchers.includes(prize.voucherCode)) {
        user.savedVouchers.push(prize.voucherCode);
      }
    } else if (prize.type === 'acc_random') {
      const giftPur = {
        id: `pur_${crypto.randomBytes(6).toString('hex')}`,
        accountId: 'gift_wheel',
        code: `#MS${Math.floor(8000 + Math.random() * 999)}`,
        title: `Phần Thưởng ${mode} · Acc VIP Random Chọn Lọc`,
        game: 'Liên Quân Mobile',
        pricePaid: 0,
        buyerId: user.id,
        buyerUsername: user.username,
        credentials: {
          loginUser: `kronos_gift_${Math.floor(1000 + Math.random() * 8999)}`,
          loginPass: `WinVip@${Math.floor(1000 + Math.random() * 8999)}`,
          securityNote: 'Quà trúng thưởng từ Mini-Game KRONOS SHOP.',
        },
        purchasedAt: new Date().toISOString(),
      };
      db.purchasedAccounts.unshift(giftPur);
    }

    store.pushLiveOrder(user.username, `Vừa trúng ${prize.label} tại ${mode}`, prize.value);
    store.commit();

    const payload = { prize, prizeIndex, usedFreeSpin, user: store.sanitizeUser(user) };
    store.saveIdempotency(idemKey, 200, payload);
    res.json(payload);
  });

  // Customer Support & Warranty Tickets
  app.post('/api/tickets', requireAuth, (req, res) => {
    const db = store.getState();
    const user = req.authUser!;
    const { orderRef, subject, category, message } = req.body || {};
    if (!String(subject || '').trim() || !String(message || '').trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tiêu đề và nội dung yêu cầu.' });
      return;
    }
    const ticket: SupportTicket = {
      id: `tkt_${crypto.randomBytes(6).toString('hex')}`,
      ticketCode: `BH-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: user.id,
      username: user.username,
      orderRef: String(orderRef || 'CHUNG').trim(),
      subject: String(subject).trim(),
      category: ['warranty', 'order', 'deposit', 'other'].includes(category) ? category : 'warranty',
      status: 'open',
      messages: [
        {
          id: `msg_${crypto.randomBytes(5).toString('hex')}`,
          sender: 'user',
          senderName: user.username,
          content: String(message).trim(),
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.tickets.unshift(ticket);
    store.commit();
    res.status(201).json({ ticket });
  });

  app.post('/api/tickets/:id/reply', requireAuth, (req, res) => {
    const db = store.getState();
    const user = req.authUser!;
    const ticket = db.tickets.find((t) => t.id === req.params.id && t.userId === user.id);
    if (!ticket) {
      res.status(404).json({ error: 'Không tìm thấy phiếu hỗ trợ.' });
      return;
    }
    const content = String(req.body?.content || '').trim();
    if (!content) {
      res.status(400).json({ error: 'Nội dung phản hồi không được để trống.' });
      return;
    }
    ticket.messages.push({
      id: `msg_${crypto.randomBytes(5).toString('hex')}`,
      sender: 'user',
      senderName: user.username,
      content,
      createdAt: new Date().toISOString(),
    });
    ticket.updatedAt = new Date().toISOString();
    store.commit();
    res.json({ ticket });
  });

  // Customer verified review
  app.post('/api/reviews', requireAuth, (req, res) => {
    const db = store.getState();
    const user = req.authUser!;
    const { orderId, itemLabel, rating, comment } = req.body || {};
    const numRating = Math.min(5, Math.max(1, Number(rating) || 5));
    if (!String(comment || '').trim()) {
      res.status(400).json({ error: 'Vui lòng nhập nhận xét của bạn.' });
      return;
    }
    const order = db.orders.find((o) => o.id === orderId && o.userId === user.id);
    if (order) order.reviewed = true;

    db.reviews.unshift({
      id: `rev_${crypto.randomBytes(5).toString('hex')}`,
      username: user.username,
      itemLabel: String(itemLabel || order?.serviceTitle || 'Đơn hàng đã xác thực').trim(),
      rating: numRating,
      comment: String(comment).trim(),
      approved: true,
      createdAt: new Date().toISOString(),
    });
    store.commit();
    res.status(201).json({ ok: true });
  });

  // Mark notifications read
  app.post('/api/notifications/read', requireAuth, (req, res) => {
    for (const n of req.authUser!.notifications) {
      n.read = true;
    }
    store.commit();
    res.json({ ok: true });
  });

  // ======================== ENTERPRISE ADMIN API (STRICTLY GUARDED) ========================
  app.get('/api/admin/state', requireAdmin, (_req, res) => {
    res.json(store.buildAdminState());
  });

  // 2. Accounts CRUD
  app.post('/api/admin/accounts', requireAdmin, (req, res) => {
    const db = store.getState();
    const body = req.body || {};
    const code = String(body.code || `#MS${Math.floor(9100 + Math.random() * 899)}`).trim();
    const images: string[] = Array.isArray(body.images)
      ? body.images.filter((u: unknown) => isSafeUrl(u))
      : [];
    const acc: GameAccountRecord = {
      id: `acc_${crypto.randomBytes(5).toString('hex')}`,
      code,
      title: String(body.title || 'Tài khoản VIP mới').trim(),
      game: String(body.game || 'Liên Quân Mobile').trim(),
      segment: ['vip', 'sale', 'clean', 'random'].includes(body.segment) ? body.segment : 'vip',
      rank: String(body.rank || 'Cao Thủ').trim(),
      originalPrice: Math.max(0, Number(body.originalPrice) || 0),
      price: Math.max(0, Number(body.price) || 0),
      flashSale: Boolean(body.flashSale),
      flashStockLeft: body.flashSale ? Math.max(1, Number(body.flashStockLeft) || 1) : undefined,
      flashStockTotal: body.flashSale ? Math.max(1, Number(body.flashStockTotal) || 3) : undefined,
      images: images.length > 0 ? images : ['/src/assets/images/card_moba_vip_1795944417147.jpg'],
      highlights: Array.isArray(body.highlights) ? body.highlights.map(String) : ['Trắng thông tin', 'Bảo hành 1 đổi 1'],
      specs: typeof body.specs === 'object' && body.specs ? body.specs : { 'Tựa game': String(body.game || '') },
      cleanInfo: body.cleanInfo !== false,
      warrantyText: String(body.warrantyText || 'Bảo hành 1 đổi 1').trim(),
      status: ['available', 'sold', 'hidden'].includes(body.status) ? body.status : 'available',
      createdAt: new Date().toISOString(),
      credentials: {
        loginUser: String(body.credentials?.loginUser || '').trim(),
        loginPass: String(body.credentials?.loginPass || '').trim(),
        securityNote: String(body.credentials?.securityNote || '').trim(),
      },
    };
    db.accounts.unshift(acc);
    store.addAudit(req.authUser!.username, 'ACCOUNT_CREATE', `Thêm Acc ${acc.code} (${acc.price.toLocaleString('vi-VN')}đ)`);
    store.commit();
    res.status(201).json({ account: acc });
  });

  app.put('/api/admin/accounts/:id', requireAdmin, (req, res) => {
    const db = store.getState();
    const acc = db.accounts.find((a) => a.id === req.params.id);
    if (!acc) {
      res.status(404).json({ error: 'Không tìm thấy Acc.' });
      return;
    }
    const body = req.body || {};
    if (body.code) acc.code = String(body.code).trim();
    if (body.title) acc.title = String(body.title).trim();
    if (body.game) acc.game = String(body.game).trim();
    if (['vip', 'sale', 'clean', 'random'].includes(body.segment)) acc.segment = body.segment;
    if (body.rank !== undefined) acc.rank = String(body.rank).trim();
    if (body.originalPrice !== undefined) acc.originalPrice = Math.max(0, Number(body.originalPrice) || 0);
    if (body.price !== undefined) acc.price = Math.max(0, Number(body.price) || 0);
    if (body.flashSale !== undefined) acc.flashSale = Boolean(body.flashSale);
    if (Array.isArray(body.images)) {
      const safeImgs = body.images.filter((u: unknown) => isSafeUrl(u));
      if (safeImgs.length > 0) acc.images = safeImgs;
    }
    if (Array.isArray(body.highlights)) acc.highlights = body.highlights.map(String);
    if (body.specs && typeof body.specs === 'object') acc.specs = body.specs;
    if (body.cleanInfo !== undefined) acc.cleanInfo = Boolean(body.cleanInfo);
    if (body.warrantyText !== undefined) acc.warrantyText = String(body.warrantyText);
    if (['available', 'sold', 'hidden'].includes(body.status)) acc.status = body.status;
    if (body.credentials) {
      acc.credentials = {
        loginUser: String(body.credentials.loginUser ?? acc.credentials.loginUser),
        loginPass: String(body.credentials.loginPass ?? acc.credentials.loginPass),
        securityNote: String(body.credentials.securityNote ?? acc.credentials.securityNote),
      };
    }
    store.addAudit(req.authUser!.username, 'ACCOUNT_UPDATE', `Cập nhật Acc ${acc.code} (Giá: ${acc.price.toLocaleString('vi-VN')}đ)`);
    store.commit();
    res.json({ account: acc });
  });

  app.delete('/api/admin/accounts/:id', requireAdmin, (req, res) => {
    const db = store.getState();
    const idx = db.accounts.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy Acc.' });
      return;
    }
    const [removed] = db.accounts.splice(idx, 1);
    store.addAudit(req.authUser!.username, 'ACCOUNT_DELETE', `Xóa Acc ${removed.code}`);
    store.commit();
    res.json({ ok: true });
  });

  // 3. Services & Keys CRUD
  app.post('/api/admin/services', requireAdmin, (req, res) => {
    const db = store.getState();
    const b = req.body || {};
    const srv: ServicePackageRecord = {
      id: `srv_${crypto.randomBytes(5).toString('hex')}`,
      kind: ['boosting', 'topup', 'key'].includes(b.kind) ? b.kind : 'boosting',
      zone: String(b.zone || 'Cày Rank').trim(),
      game: String(b.game || 'Liên Quân Mobile').trim(),
      title: String(b.title || 'Gói dịch vụ mới').trim(),
      subtitle: String(b.subtitle || '').trim(),
      price: Math.max(0, Number(b.price) || 0),
      originalPrice: b.originalPrice ? Math.max(0, Number(b.originalPrice)) : undefined,
      estimatedTime: String(b.estimatedTime || '1 – 6 giờ').trim(),
      image: isSafeUrl(b.image) ? String(b.image) : '/src/assets/images/card_moba_vip_1795944417147.jpg',
      requiresPassword: Boolean(b.requiresPassword),
      requiresServer: Boolean(b.requiresServer),
      requiresLoginPortal: Boolean(b.requiresLoginPortal),
      servers: Array.isArray(b.servers) ? b.servers.map(String) : ['Việt Nam'],
      loginPortals: Array.isArray(b.loginPortals) ? b.loginPortals.map(String) : ['Garena'],
      addons: Array.isArray(b.addons) ? b.addons : [],
      featured: Boolean(b.featured),
      active: b.active !== false,
      keyStock: Array.isArray(b.keyStock) ? b.keyStock.map(String).filter(Boolean) : [],
    };
    db.services.unshift(srv);
    store.addAudit(req.authUser!.username, 'SERVICE_CREATE', `Thêm dịch vụ: ${srv.title}`);
    store.commit();
    res.status(201).json({ service: srv });
  });

  app.put('/api/admin/services/:id', requireAdmin, (req, res) => {
    const db = store.getState();
    const srv = db.services.find((s) => s.id === req.params.id);
    if (!srv) {
      res.status(404).json({ error: 'Không tìm thấy dịch vụ.' });
      return;
    }
    const b = req.body || {};
    if (['boosting', 'topup', 'key'].includes(b.kind)) srv.kind = b.kind;
    if (b.zone !== undefined) srv.zone = String(b.zone);
    if (b.game !== undefined) srv.game = String(b.game);
    if (b.title !== undefined) srv.title = String(b.title);
    if (b.subtitle !== undefined) srv.subtitle = String(b.subtitle);
    if (b.price !== undefined) srv.price = Math.max(0, Number(b.price) || 0);
    if (b.originalPrice !== undefined) srv.originalPrice = Number(b.originalPrice) || undefined;
    if (b.estimatedTime !== undefined) srv.estimatedTime = String(b.estimatedTime);
    if (b.image && isSafeUrl(b.image)) srv.image = String(b.image);
    if (b.requiresPassword !== undefined) srv.requiresPassword = Boolean(b.requiresPassword);
    if (b.requiresServer !== undefined) srv.requiresServer = Boolean(b.requiresServer);
    if (b.requiresLoginPortal !== undefined) srv.requiresLoginPortal = Boolean(b.requiresLoginPortal);
    if (Array.isArray(b.servers)) srv.servers = b.servers.map(String);
    if (Array.isArray(b.loginPortals)) srv.loginPortals = b.loginPortals.map(String);
    if (Array.isArray(b.addons)) srv.addons = b.addons;
    if (b.featured !== undefined) srv.featured = Boolean(b.featured);
    if (b.active !== undefined) srv.active = Boolean(b.active);
    if (Array.isArray(b.keyStock)) srv.keyStock = b.keyStock.map(String).filter(Boolean);
    store.addAudit(req.authUser!.username, 'SERVICE_UPDATE', `Cập nhật dịch vụ: ${srv.title}`);
    store.commit();
    res.json({ service: srv });
  });

  app.delete('/api/admin/services/:id', requireAdmin, (req, res) => {
    const db = store.getState();
    const idx = db.services.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy dịch vụ.' });
      return;
    }
    const [removed] = db.services.splice(idx, 1);
    store.addAudit(req.authUser!.username, 'SERVICE_DELETE', `Xóa dịch vụ: ${removed.title}`);
    store.commit();
    res.json({ ok: true });
  });

  // 4. Orders Manager (Progress, Note, Status + Auto-Refund on Cancel)
  app.put('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const db = store.getState();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
      return;
    }
    const prevStatus = order.status;
    const { status, progress, boosterNote } = req.body || {};

    if (['pending', 'processing', 'completed', 'cancelled'].includes(status)) {
      order.status = status;
    }
    if (progress !== undefined) {
      order.progress = Math.min(100, Math.max(0, Number(progress) || 0));
    }
    if (order.status === 'completed') order.progress = 100;
    if (boosterNote !== undefined) order.boosterNote = String(boosterNote).trim();
    order.updatedAt = new Date().toISOString();

    const owner = db.users.find((u) => u.id === order.userId);
    if (owner) {
      if (order.status === 'cancelled' && prevStatus !== 'cancelled') {
        owner.balance += order.pricePaid;
        store.addBalanceLog(owner, order.pricePaid, `Hoàn tiền tự động hủy đơn ${order.orderCode}`);
        store.pushNotification(
          owner,
          `Hoàn tiền đơn ${order.orderCode}`,
          `Đơn đã hủy và hoàn ${order.pricePaid.toLocaleString('vi-VN')}đ vào ví. ${order.boosterNote || ''}`,
          'order'
        );
      } else {
        store.pushNotification(
          owner,
          `Cập nhật đơn ${order.orderCode} (${order.progress}%)`,
          order.boosterNote || `Trạng thái đơn dịch vụ đã cập nhật sang ${order.status}.`,
          'order'
        );
      }
    }

    store.addAudit(
      req.authUser!.username,
      'ORDER_UPDATE',
      `Đơn ${order.orderCode}: ${prevStatus} → ${order.status} (${order.progress}%)`
    );
    store.commit();
    res.json({ order });
  });

  // 5. Deposits Approve / Reject & Telco Rates
  app.post('/api/admin/deposits/:id/approve', requireAdmin, (req, res) => {
    const db = store.getState();
    const dep = db.deposits.find((d) => d.id === req.params.id);
    if (!dep || dep.status !== 'pending') {
      res.status(409).json({ error: 'Giao dịch không tồn tại hoặc đã được xử lý.' });
      return;
    }
    const user = db.users.find((u) => u.id === dep.userId);
    if (!user) {
      res.status(404).json({ error: 'Không tìm thấy thành viên.' });
      return;
    }

    dep.status = 'approved';
    dep.processedAt = new Date().toISOString();

    user.balance += dep.receivedAmount;
    user.totalDeposited += dep.amount;
    user.weeklyDeposited += dep.amount;
    user.monthlyDeposited += dep.amount;
    const prevVip = user.vipLevel;
    user.vipLevel = store.computeVipLevel(user.totalDeposited);

    store.addBalanceLog(user, dep.receivedAmount, `Duyệt nạp ${dep.method === 'bank' ? 'Bank' : 'Thẻ'} (${dep.provider})`);
    store.pushNotification(
      user,
      `Nạp tiền thành công +${dep.receivedAmount.toLocaleString('vi-VN')}đ`,
      user.vipLevel > prevVip
        ? `Chúc mừng bạn đã thăng hạng VIP ${user.vipLevel}!`
        : `Số dư ví đã được cộng từ giao dịch ${dep.provider}.`,
      'deposit'
    );

    // Affiliate commission auto-credit
    if (user.referredBy) {
      const refUser = db.users.find((u) => u.username === user.referredBy);
      if (refUser) {
        const comm = Math.floor((dep.receivedAmount * refUser.affiliateRate) / 100);
        if (comm > 0) {
          refUser.balance += comm;
          refUser.affiliateEarnings += comm;
          store.addBalanceLog(refUser, comm, `Hoa hồng Affiliate (${refUser.affiliateRate}%) từ ${user.username}`);
          store.pushNotification(
            refUser,
            `Nhận hoa hồng +${comm.toLocaleString('vi-VN')}đ`,
            `Thành viên bạn giới thiệu vừa nạp tiền thành công.`,
            'deposit'
          );
        }
      }
    }

    store.pushLiveDeposit(user.username, dep.method === 'bank' ? `VietQR ${dep.provider}` : `Thẻ ${dep.provider}`, dep.receivedAmount);
    store.addAudit(
      req.authUser!.username,
      'DEPOSIT_APPROVE',
      `Duyệt nạp ${dep.receivedAmount.toLocaleString('vi-VN')}đ cho ${user.username} (${dep.provider})`
    );
    store.commit();
    res.json({ deposit: dep });
  });

  app.post('/api/admin/deposits/:id/reject', requireAdmin, (req, res) => {
    const db = store.getState();
    const dep = db.deposits.find((d) => d.id === req.params.id);
    if (!dep || dep.status !== 'pending') {
      res.status(409).json({ error: 'Giao dịch không tồn tại hoặc đã xử lý.' });
      return;
    }
    dep.status = 'rejected';
    dep.rejectReason = String(req.body?.reason || 'Thẻ sai hoặc không khớp giao dịch').trim();
    dep.processedAt = new Date().toISOString();

    const user = db.users.find((u) => u.id === dep.userId);
    if (user) {
      store.pushNotification(
        user,
        `Từ chối lệnh nạp ${dep.provider}`,
        `Lý do: ${dep.rejectReason}`,
        'deposit'
      );
    }
    store.addAudit(req.authUser!.username, 'DEPOSIT_REJECT', `Từ chối lệnh nạp của ${dep.username}: ${dep.rejectReason}`);
    store.commit();
    res.json({ deposit: dep });
  });

  app.put('/api/admin/telco-rates', requireAdmin, (req, res) => {
    const db = store.getState();
    if (!Array.isArray(req.body?.telcoRates)) {
      res.status(400).json({ error: 'Dữ liệu chiết khấu không hợp lệ.' });
      return;
    }
    db.telcoRates = req.body.telcoRates.map((t: Record<string, unknown>) => ({
      telco: String(t.telco),
      discountPercent: Math.min(50, Math.max(0, Number(t.discountPercent) || 0)),
      active: Boolean(t.active),
      accentColor: String(t.accentColor || '#E5B84B'),
    }));
    store.addAudit(req.authUser!.username, 'TELCO_UPDATE', 'Cập nhật bảng chiết khấu nhà mạng thẻ cào.');
    store.commit();
    res.json({ telcoRates: db.telcoRates });
  });

  // 6. Bank Accounts & VietQR CRUD
  app.post('/api/admin/banks', requireAdmin, (req, res) => {
    const db = store.getState();
    const b = req.body || {};
    const bank: BankAccountConfig = {
      id: `bnk_${crypto.randomBytes(5).toString('hex')}`,
      bankName: String(b.bankName || '').trim(),
      bankCode: String(b.bankCode || 'MB').trim().toUpperCase(),
      accountNumber: String(b.accountNumber || '').trim(),
      accountHolder: String(b.accountHolder || '').trim().toUpperCase(),
      branch: String(b.branch || '').trim(),
      transferPrefix: String(b.transferPrefix || 'NAPSHOP').trim().toUpperCase(),
      active: b.active !== false,
    };
    if (!bank.bankName || !bank.accountNumber || !bank.accountHolder) {
      res.status(400).json({ error: 'Vui lòng điền đủ Ngân hàng, Số tài khoản và Chủ tài khoản.' });
      return;
    }
    db.banks.push(bank);
    store.addAudit(req.authUser!.username, 'BANK_ADD', `Thêm ngân hàng ${bank.bankName} (${bank.accountNumber})`);
    store.commit();
    res.status(201).json({ bank });
  });

  app.put('/api/admin/banks/:id', requireAdmin, (req, res) => {
    const db = store.getState();
    const bank = db.banks.find((item) => item.id === req.params.id);
    if (!bank) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản ngân hàng.' });
      return;
    }
    const b = req.body || {};
    if (b.bankName !== undefined) bank.bankName = String(b.bankName).trim();
    if (b.bankCode !== undefined) bank.bankCode = String(b.bankCode).trim().toUpperCase();
    if (b.accountNumber !== undefined) bank.accountNumber = String(b.accountNumber).trim();
    if (b.accountHolder !== undefined) bank.accountHolder = String(b.accountHolder).trim().toUpperCase();
    if (b.branch !== undefined) bank.branch = String(b.branch).trim();
    if (b.transferPrefix !== undefined) bank.transferPrefix = String(b.transferPrefix).trim().toUpperCase();
    if (b.active !== undefined) bank.active = Boolean(b.active);
    store.addAudit(req.authUser!.username, 'BANK_UPDATE', `Cập nhật ngân hàng ${bank.bankName}`);
    store.commit();
    res.json({ bank });
  });

  app.delete('/api/admin/banks/:id', requireAdmin, (req, res) => {
    const db = store.getState();
    const idx = db.banks.findIndex((item) => item.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy ngân hàng.' });
      return;
    }
    const [removed] = db.banks.splice(idx, 1);
    store.addAudit(req.authUser!.username, 'BANK_DELETE', `Xóa ngân hàng ${removed.bankName}`);
    store.commit();
    res.json({ ok: true });
  });

  // 7. Users, VIP, Affiliate & Manual Balance Adjustment
  app.post('/api/admin/users/:id/balance', requireAdmin, (req, res) => {
    const db = store.getState();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Không tìm thấy thành viên.' });
      return;
    }
    const delta = Number(req.body?.delta);
    const reason = String(req.body?.reason || 'Điều chỉnh số dư từ Quản trị viên').trim();
    if (!Number.isFinite(delta) || delta === 0) {
      res.status(400).json({ error: 'Số tiền điều chỉnh phải khác 0.' });
      return;
    }
    target.balance = Math.max(0, target.balance + delta);
    store.addBalanceLog(target, delta, reason);
    store.pushNotification(
      target,
      delta > 0 ? `Cộng +${delta.toLocaleString('vi-VN')}đ vào ví` : `Trừ ${Math.abs(delta).toLocaleString('vi-VN')}đ từ ví`,
      reason,
      'deposit'
    );
    store.addAudit(
      req.authUser!.username,
      'BALANCE_ADJUST',
      `${delta > 0 ? '+' : ''}${delta.toLocaleString('vi-VN')}đ cho ${target.username} (${reason})`
    );
    store.commit();
    res.json({ user: store.sanitizeUser(target) });
  });

  app.put('/api/admin/users/:id', requireAdmin, (req, res) => {
    const db = store.getState();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Không tìm thấy thành viên.' });
      return;
    }
    const b = req.body || {};
    if (b.vipLevel !== undefined) target.vipLevel = Math.min(5, Math.max(0, Number(b.vipLevel) || 0));
    if (b.affiliateRate !== undefined) target.affiliateRate = Math.min(30, Math.max(0, Number(b.affiliateRate) || 0));
    if (b.locked !== undefined && target.id !== req.authUser!.id) target.locked = Boolean(b.locked);
    if (['user', 'ctv', 'admin'].includes(b.role) && target.id !== req.authUser!.id) target.role = b.role;
    store.addAudit(req.authUser!.username, 'USER_UPDATE', `Cập nhật thành viên ${target.username} (VIP ${target.vipLevel}, Role: ${target.role})`);
    store.commit();
    res.json({ user: store.sanitizeUser(target) });
  });

  // 8. Warranty & Support Tickets Admin
  app.post('/api/admin/tickets/:id/reply', requireAdmin, (req, res) => {
    const db = store.getState();
    const ticket = db.tickets.find((t) => t.id === req.params.id);
    if (!ticket) {
      res.status(404).json({ error: 'Không tìm thấy phiếu hỗ trợ.' });
      return;
    }
    const content = String(req.body?.content || '').trim();
    const status = req.body?.status;
    if (content) {
      ticket.messages.push({
        id: `msg_${crypto.randomBytes(5).toString('hex')}`,
        sender: 'admin',
        senderName: 'CSKH KRONOS',
        content,
        createdAt: new Date().toISOString(),
      });
    }
    if (['open', 'in_progress', 'resolved'].includes(status)) {
      ticket.status = status;
    } else if (ticket.status === 'open') {
      ticket.status = 'in_progress';
    }
    ticket.updatedAt = new Date().toISOString();

    const owner = db.users.find((u) => u.id === ticket.userId);
    if (owner) {
      store.pushNotification(
        owner,
        `Phản hồi phiếu ${ticket.ticketCode}`,
        content || `Trạng thái phiếu bảo hành đã chuyển sang ${ticket.status}.`,
        'ticket'
      );
    }
    store.addAudit(req.authUser!.username, 'TICKET_REPLY', `Phản hồi phiếu ${ticket.ticketCode} (${ticket.status})`);
    store.commit();
    res.json({ ticket });
  });

  // 9. Marketing: Banners, Marquee, Flash Sale, Welcome Popup
  app.put('/api/admin/marketing', requireAdmin, (req, res) => {
    const db = store.getState();
    const b = req.body || {};
    if (Array.isArray(b.banners)) {
      db.banners = b.banners.map((item: Record<string, unknown>, idx: number) => ({
        id: String(item.id || `bnr_${crypto.randomBytes(4).toString('hex')}`),
        eyebrow: String(item.eyebrow || ''),
        title: String(item.title || ''),
        subtitle: String(item.subtitle || ''),
        ctaLabel: String(item.ctaLabel || 'Khám Phá'),
        ctaRoute: String(item.ctaRoute || '/accounts'),
        image: isSafeUrl(item.image) ? String(item.image) : '/src/assets/images/hero_banner_esports_1795944418372.jpg',
        order: Number(item.order) || idx + 1,
        active: item.active !== false,
      }));
    }
    if (Array.isArray(b.marqueeItems)) {
      db.brand.marqueeItems = b.marqueeItems.map(String).filter((s: string) => s.trim().length > 0);
    }
    if (b.flashSale) {
      db.flashSale = {
        active: Boolean(b.flashSale.active),
        title: String(b.flashSale.title || db.flashSale.title),
        endsAt: String(b.flashSale.endsAt || db.flashSale.endsAt),
      };
    }
    if (b.welcomePopup) {
      db.welcomePopup = {
        enabled: Boolean(b.welcomePopup.enabled),
        title: String(b.welcomePopup.title || ''),
        subtitle: String(b.welcomePopup.subtitle || ''),
        content: String(b.welcomePopup.content || ''),
        image: isSafeUrl(b.welcomePopup.image) ? String(b.welcomePopup.image) : db.welcomePopup.image,
        ctaLabel: String(b.welcomePopup.ctaLabel || 'Khám Phá'),
        ctaRoute: String(b.welcomePopup.ctaRoute || '/vouchers'),
      };
    }
    store.addAudit(req.authUser!.username, 'MARKETING_UPDATE', 'Cập nhật Banner, Flash Sale, Marquee & Thông báo Popup.');
    store.commit();
    res.json({ ok: true });
  });

  // 10. Top Nạp & Customer Reviews
  app.put('/api/admin/top-reviews', requireAdmin, (req, res) => {
    const db = store.getState();
    const b = req.body || {};
    if (Array.isArray(b.topRewards)) {
      db.topRewards = b.topRewards;
    }
    if (b.resetWeekly) {
      for (const u of db.users) u.weeklyDeposited = 0;
      store.addAudit(req.authUser!.username, 'TOP_RESET_WEEKLY', 'Đã đặt lại bảng xếp hạng Top Nạp Tuần.');
    }
    if (b.resetMonthly) {
      for (const u of db.users) u.monthlyDeposited = 0;
      store.addAudit(req.authUser!.username, 'TOP_RESET_MONTHLY', 'Đã đặt lại bảng xếp hạng Top Nạp Tháng.');
    }
    if (b.toggleReviewId) {
      const rev = db.reviews.find((r) => r.id === b.toggleReviewId);
      if (rev) rev.approved = !rev.approved;
    }
    if (b.deleteReviewId) {
      db.reviews = db.reviews.filter((r) => r.id !== b.deleteReviewId);
    }
    store.commit();
    res.json({ ok: true });
  });

  // 11. Gamification: Vouchers, Wheel Prizes, Check-in Rewards
  app.put('/api/admin/gamification', requireAdmin, (req, res) => {
    const db = store.getState();
    const b = req.body || {};
    if (Array.isArray(b.vouchers)) db.vouchers = b.vouchers;
    if (Array.isArray(b.wheelPrizes)) db.wheelPrizes = b.wheelPrizes;
    if (Array.isArray(b.checkInRewards)) db.checkInRewards = b.checkInRewards;
    if (b.wheelSpinCost !== undefined) db.system.wheelSpinCost = Math.max(0, Number(b.wheelSpinCost) || 0);
    store.addAudit(req.authUser!.username, 'GAMIFICATION_UPDATE', 'Cập nhật Voucher, Vòng Quay May Mắn & Quà Điểm Danh.');
    store.commit();
    res.json({ ok: true });
  });

  // 12. Branding & Floating Contact Links
  app.put('/api/admin/branding', requireAdmin, (req, res) => {
    const db = store.getState();
    const b = req.body || {};
    if (b.brand) {
      db.brand = {
        ...db.brand,
        shopName: String(b.brand.shopName || db.brand.shopName).trim(),
        slogan: String(b.brand.slogan || db.brand.slogan).trim(),
        logoText: String(b.brand.logoText || db.brand.logoText).trim(),
        footerDescription: String(b.brand.footerDescription || db.brand.footerDescription).trim(),
        warrantyCommitment: String(b.brand.warrantyCommitment || db.brand.warrantyCommitment).trim(),
      };
    }
    if (b.contact) {
      const c = b.contact;
      db.contact = {
        messenger: isSafeUrl(c.messenger) ? String(c.messenger) : db.contact.messenger,
        zalo: isSafeUrl(c.zalo) ? String(c.zalo) : db.contact.zalo,
        discord: isSafeUrl(c.discord) ? String(c.discord) : db.contact.discord,
        telegram: isSafeUrl(c.telegram) ? String(c.telegram) : db.contact.telegram,
        hotline: String(c.hotline || db.contact.hotline).trim(),
        workingHours: String(c.workingHours || db.contact.workingHours).trim(),
      };
    }
    store.addAudit(req.authUser!.username, 'BRANDING_UPDATE', 'Cập nhật thương hiệu, Footer và kênh Liên hệ nhanh.');
    store.commit();
    res.json({ ok: true });
  });

  // 14. System Settings, Maintenance Mode & Admin Password
  app.put('/api/admin/system', requireAdmin, (req, res) => {
    const db = store.getState();
    const b = req.body || {};
    if (b.maintenance) {
      const prev = db.maintenance.enabled;
      db.maintenance = {
        enabled: Boolean(b.maintenance.enabled),
        title: String(b.maintenance.title || db.maintenance.title).trim(),
        reason: String(b.maintenance.reason || db.maintenance.reason).trim(),
        estimatedEnd: String(b.maintenance.estimatedEnd || db.maintenance.estimatedEnd),
        progressPercent: Math.min(100, Math.max(0, Number(b.maintenance.progressPercent) || 0)),
      };
      if (prev !== db.maintenance.enabled) {
        store.addAudit(
          req.authUser!.username,
          'MAINTENANCE_TOGGLE',
          db.maintenance.enabled ? 'BẬT chế độ Bảo Trì Website (khóa khách hàng).' : 'TẮT chế độ Bảo Trì Website (mở lại bình thường).'
        );
      }
    }
    if (b.system) {
      db.system = {
        ...db.system,
        showLiveFeeds: Boolean(b.system.showLiveFeeds),
        showLiveToast: Boolean(b.system.showLiveToast),
        defaultAffiliateRate: Math.min(30, Math.max(0, Number(b.system.defaultAffiliateRate) || 5)),
      };
    }
    if (b.newAdminPassword) {
      const pw = String(b.newAdminPassword);
      if (pw.length < 6) {
        res.status(400).json({ error: 'Mật khẩu mới tối thiểu 6 ký tự.' });
        return;
      }
      req.authUser!.passwordHash = hashPassword(pw);
      store.addAudit(req.authUser!.username, 'ADMIN_PASSWORD_CHANGE', 'Đổi mật khẩu tài khoản Quản trị viên.');
    }
    store.commit();
    res.json({ ok: true, maintenance: db.maintenance, system: db.system });
  });

  // Backup Export & Import JSON
  app.get('/api/admin/backup/export', requireAdmin, (req, res) => {
    store.addAudit(req.authUser!.username, 'BACKUP_EXPORT', 'Xuất tệp sao lưu toàn bộ dữ liệu JSON.');
    store.commit();
    res.json(store.getState());
  });

  app.post('/api/admin/backup/import', requireAdmin, (req, res) => {
    const incoming = req.body as DatabaseState;
    if (!incoming || !Array.isArray(incoming.users) || !Array.isArray(incoming.accounts) || !incoming.brand) {
      res.status(400).json({ error: 'Tệp JSON sao lưu không đúng định dạng hệ thống.' });
      return;
    }
    store.replaceAll(incoming, req.authUser!.username);
    res.json({ ok: true });
  });

  // Frontend Vite Middleware or Production Static
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KRONOS SHOP Enterprise server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

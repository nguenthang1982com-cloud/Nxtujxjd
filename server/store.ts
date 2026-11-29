import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  VIP_TIERS,
  type AdminStatePayload,
  type BootstrapPayload,
  type GameAccountPublic,
  type ServicePackage,
  type TopDepositorEntry,
  type UserPublic,
  type UserRecord,
} from '../src/types.ts';
import { createInitialDatabase, type DatabaseState } from './seed.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

interface SessionEntry {
  token: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
}

type SseListener = (event: { type: string; payload: unknown }) => void;

class StoreManager {
  private db: DatabaseState;
  private sessions = new Map<string, SessionEntry>();
  private idempotencyCache = new Map<string, { timestamp: number; response: unknown; status: number }>();
  private listeners = new Set<SseListener>();

  constructor() {
    this.db = this.loadFromDisk();
  }

  private loadFromDisk(): DatabaseState {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed && Array.isArray(parsed.users) && parsed.brand) {
          return parsed;
        }
      }
    } catch {
      // Fall back to fresh seed
    }
    const fresh = createInitialDatabase();
    this.saveToDisk(fresh);
    return fresh;
  }

  private saveToDisk(state: DatabaseState = this.db): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmp = `${DB_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
      fs.renameSync(tmp, DB_FILE);
    } catch (err) {
      console.error('Failed to persist store:', err);
    }
  }

  public getState(): DatabaseState {
    return this.db;
  }

  public commit(broadcastEvent?: { type: string; payload: unknown }): void {
    this.db.version += 1;
    this.saveToDisk(this.db);
    this.emit({ type: 'sync', payload: { version: this.db.version } });
    if (broadcastEvent) {
      this.emit(broadcastEvent);
    }
  }

  public replaceAll(newState: DatabaseState, actor: string): void {
    newState.version = (this.db.version || 1) + 1;
    this.db = newState;
    this.addAudit(actor, 'BACKUP_IMPORT', 'Khôi phục toàn bộ cơ sở dữ liệu từ tệp JSON.');
    this.commit();
  }

  public subscribe(listener: SseListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(event: { type: string; payload: unknown }): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch {
        // Ignore broken SSE client
      }
    }
  }

  public createSession(userId: string, remember: boolean): SessionEntry {
    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    const ttl = remember ? 30 * 86400_000 : 12 * 3600_000;
    const entry: SessionEntry = {
      token,
      userId,
      createdAt: now,
      expiresAt: now + ttl,
    };
    this.sessions.set(token, entry);
    return entry;
  }

  public getSessionUser(token: string | null | undefined): UserRecord | null {
    if (!token) return null;
    const session = this.sessions.get(token);
    if (!session) return null;
    if (Date.now() > session.expiresAt) {
      this.sessions.delete(token);
      return null;
    }
    const user = this.db.users.find((u) => u.id === session.userId) || null;
    if (!user || user.locked) return null;
    return user;
  }

  public revokeSession(token: string | null | undefined): void {
    if (token) this.sessions.delete(token);
  }

  public checkIdempotency(key: string | undefined): { status: number; response: unknown } | null {
    if (!key) return null;
    const now = Date.now();
    for (const [k, v] of this.idempotencyCache.entries()) {
      if (now - v.timestamp > 60_000) this.idempotencyCache.delete(k);
    }
    const cached = this.idempotencyCache.get(key);
    return cached ? { status: cached.status, response: cached.response } : null;
  }

  public saveIdempotency(key: string | undefined, status: number, response: unknown): void {
    if (!key) return;
    this.idempotencyCache.set(key, { timestamp: Date.now(), status, response });
  }

  public maskUsername(username: string): string {
    if (username.length <= 4) return `${username[0] || '*'}***`;
    return `${username.slice(0, 3)}***${username.slice(-2)}`;
  }

  public computeVipLevel(totalDeposited: number): number {
    let level = 0;
    for (const tier of VIP_TIERS) {
      if (totalDeposited >= tier.minDeposit) {
        level = tier.level;
      }
    }
    return level;
  }

  public getVipDiscountPercent(vipLevel: number): number {
    return VIP_TIERS.find((t) => t.level === vipLevel)?.discountPercent ?? 0;
  }

  public sanitizeUser(u: UserRecord): UserPublic {
    const { passwordHash: _ph, notifications: _n, ...pub } = u;
    return pub;
  }

  public pushNotification(
    user: UserRecord,
    title: string,
    message: string,
    type: 'deposit' | 'order' | 'ticket' | 'system'
  ): void {
    user.notifications.unshift({
      id: `ntf_${crypto.randomBytes(6).toString('hex')}`,
      title,
      message,
      type,
      read: false,
      createdAt: new Date().toISOString(),
    });
    if (user.notifications.length > 40) {
      user.notifications = user.notifications.slice(0, 40);
    }
  }

  public addBalanceLog(user: UserRecord, delta: number, reason: string): void {
    this.db.balanceLogs.unshift({
      id: `bl_${crypto.randomBytes(6).toString('hex')}`,
      userId: user.id,
      username: user.username,
      delta,
      balanceAfter: user.balance,
      reason,
      createdAt: new Date().toISOString(),
    });
    if (this.db.balanceLogs.length > 400) {
      this.db.balanceLogs = this.db.balanceLogs.slice(0, 400);
    }
  }

  public addAudit(actor: string, action: string, detail: string): void {
    this.db.auditLogs.unshift({
      id: `aud_${crypto.randomBytes(6).toString('hex')}`,
      actor,
      action,
      detail,
      createdAt: new Date().toISOString(),
    });
    if (this.db.auditLogs.length > 300) {
      this.db.auditLogs = this.db.auditLogs.slice(0, 300);
    }
  }

  public pushLiveDeposit(username: string, methodLabel: string, amount: number): void {
    const item = {
      id: `ld_${crypto.randomBytes(5).toString('hex')}`,
      usernameMasked: this.maskUsername(username),
      methodLabel,
      amount,
      status: 'Thành công',
      createdAt: new Date().toISOString(),
    };
    this.db.liveDeposits.unshift(item);
    if (this.db.liveDeposits.length > 25) {
      this.db.liveDeposits = this.db.liveDeposits.slice(0, 25);
    }
    this.emit({ type: 'live_deposit', payload: item });
  }

  public pushLiveOrder(username: string, actionText: string, amount: number): void {
    const item = {
      id: `lo_${crypto.randomBytes(5).toString('hex')}`,
      usernameMasked: this.maskUsername(username),
      actionText,
      amount,
      createdAt: new Date().toISOString(),
    };
    this.db.liveOrders.unshift(item);
    if (this.db.liveOrders.length > 25) {
      this.db.liveOrders = this.db.liveOrders.slice(0, 25);
    }
    this.emit({ type: 'live_order', payload: item });
  }

  public buildBootstrap(user: UserRecord | null): BootstrapPayload {
    const isAdmin = user?.role === 'admin';
    if (this.db.maintenance.enabled && !isAdmin) {
      return {
        maintenanceOnly: true,
        version: this.db.version,
        brand: this.db.brand,
        contact: this.db.contact,
        maintenance: this.db.maintenance,
        system: this.db.system,
        user: null,
        notifications: [],
      };
    }

    const publicAccounts: GameAccountPublic[] = this.db.accounts
      .filter((a) => a.status !== 'hidden')
      .map(({ credentials: _c, ...pub }) => pub);

    const publicServices: ServicePackage[] = this.db.services
      .filter((s) => s.active)
      .map(({ keyStock, ...pub }) => ({
        ...pub,
        keyStockCount: pub.kind === 'key' ? keyStock.length : undefined,
      }));

    const buildTop = (field: 'weeklyDeposited' | 'monthlyDeposited'): TopDepositorEntry[] =>
      this.db.users
        .filter((u) => u.role !== 'admin' && u[field] > 0)
        .sort((a, b) => b[field] - a[field])
        .slice(0, 10)
        .map((u) => ({
          usernameMasked: this.maskUsername(u.username),
          totalAmount: u[field],
          vipLevel: u.vipLevel,
        }));

    return {
      maintenanceOnly: false,
      version: this.db.version,
      brand: this.db.brand,
      contact: this.db.contact,
      maintenance: this.db.maintenance,
      system: this.db.system,
      user: user ? this.sanitizeUser(user) : null,
      notifications: user ? user.notifications : [],
      banners: [...this.db.banners].filter((b) => b.active).sort((a, b) => a.order - b.order),
      flashSale: this.db.flashSale,
      welcomePopup: this.db.welcomePopup,
      accounts: publicAccounts,
      services: publicServices,
      telcoRates: this.db.telcoRates.filter((t) => t.active),
      banks: this.db.banks.filter((b) => b.active),
      vouchers: this.db.vouchers.filter((v) => v.active && v.usedCount < v.maxUses),
      wheelPrizes: this.db.wheelPrizes,
      checkInRewards: this.db.checkInRewards,
      topRewards: this.db.topRewards,
      topWeekly: buildTop('weeklyDeposited'),
      topMonthly: buildTop('monthlyDeposited'),
      reviews: this.db.reviews.filter((r) => r.approved),
      liveDeposits: this.db.liveDeposits,
      liveOrders: this.db.liveOrders,
      stats: {
        members: this.db.baseStats.membersOffset + this.db.users.length,
        transactions:
          this.db.baseStats.transactionsOffset +
          this.db.purchasedAccounts.length +
          this.db.orders.length +
          this.db.deposits.filter((d) => d.status === 'approved').length,
        satisfaction: 99.9,
      },
      myPurchasedAccounts: user
        ? this.db.purchasedAccounts.filter((p) => p.buyerId === user.id)
        : [],
      myOrders: user ? this.db.orders.filter((o) => o.userId === user.id) : [],
      myDeposits: user ? this.db.deposits.filter((d) => d.userId === user.id) : [],
      myBalanceLogs: user ? this.db.balanceLogs.filter((l) => l.userId === user.id) : [],
      myTickets: user ? this.db.tickets.filter((t) => t.userId === user.id) : [],
    };
  }

  public buildAdminState(): AdminStatePayload {
    const todayStr = new Date().toISOString().slice(0, 10);
    const monthStr = new Date().toISOString().slice(0, 7);

    let revenueToday = 14_820_000;
    let revenueMonth = 328_450_000;

    for (const p of this.db.purchasedAccounts) {
      if (p.purchasedAt.startsWith(todayStr)) revenueToday += p.pricePaid;
      if (p.purchasedAt.startsWith(monthStr)) revenueMonth += p.pricePaid;
    }
    for (const o of this.db.orders) {
      if (o.status !== 'cancelled') {
        if (o.createdAt.startsWith(todayStr)) revenueToday += o.pricePaid;
        if (o.createdAt.startsWith(monthStr)) revenueMonth += o.pricePaid;
      }
    }

    const revenueSeries = [
      { label: 'T2', value: 18_400_000 },
      { label: 'T3', value: 24_100_000 },
      { label: 'T4', value: 21_750_000 },
      { label: 'T5', value: 29_900_000 },
      { label: 'T6', value: 34_600_000 },
      { label: 'T7', value: 42_150_000 },
      { label: 'Hôm nay', value: revenueToday },
    ];

    return {
      users: this.db.users.map((u) => this.sanitizeUser(u)),
      accounts: this.db.accounts,
      services: this.db.services,
      orders: this.db.orders,
      deposits: this.db.deposits,
      telcoRates: this.db.telcoRates,
      banks: this.db.banks,
      tickets: this.db.tickets,
      banners: [...this.db.banners].sort((a, b) => a.order - b.order),
      flashSale: this.db.flashSale,
      welcomePopup: this.db.welcomePopup,
      topRewards: this.db.topRewards,
      reviews: this.db.reviews,
      vouchers: this.db.vouchers,
      wheelPrizes: this.db.wheelPrizes,
      checkInRewards: this.db.checkInRewards,
      brand: this.db.brand,
      contact: this.db.contact,
      maintenance: this.db.maintenance,
      system: this.db.system,
      auditLogs: this.db.auditLogs,
      kpis: {
        revenueToday,
        revenueMonth,
        totalMembers: this.db.baseStats.membersOffset + this.db.users.length,
        pendingOrders: this.db.orders.filter((o) => o.status === 'pending' || o.status === 'processing').length,
        pendingTickets: this.db.tickets.filter((t) => t.status !== 'resolved').length,
        pendingDeposits: this.db.deposits.filter((d) => d.status === 'pending').length,
        revenueSeries,
      },
    };
  }
}

export const store = new StoreManager();

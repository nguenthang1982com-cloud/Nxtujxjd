export type UserRole = 'user' | 'ctv' | 'admin';

export interface VipConfig {
  level: number;
  name: string;
  minDeposit: number;
  discountPercent: number;
}

export const VIP_TIERS: VipConfig[] = [
  { level: 0, name: 'VIP 0 · Thành Viên', minDeposit: 0, discountPercent: 0 },
  { level: 1, name: 'VIP 1 · Bạch Kim', minDeposit: 500_000, discountPercent: 2 },
  { level: 2, name: 'VIP 2 · Kim Cương', minDeposit: 2_000_000, discountPercent: 4 },
  { level: 3, name: 'VIP 3 · Cao Thủ', minDeposit: 5_000_000, discountPercent: 6 },
  { level: 4, name: 'VIP 4 · Chiến Tướng', minDeposit: 15_000_000, discountPercent: 8 },
  { level: 5, name: 'VIP 5 · Hoàng Kim', minDeposit: 35_000_000, discountPercent: 12 },
];

export interface UserNotification {
  id: string;
  title: string;
  message: string;
  type: 'deposit' | 'order' | 'ticket' | 'system';
  read: boolean;
  createdAt: string;
}

export interface BalanceLog {
  id: string;
  userId: string;
  username: string;
  delta: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

export interface UserPublic {
  id: string;
  username: string;
  email: string;
  phone: string;
  avatar: string;
  role: UserRole;
  balance: number;
  coins: number;
  freeSpins: number;
  totalDeposited: number;
  weeklyDeposited: number;
  monthlyDeposited: number;
  vipLevel: number;
  affiliateRate: number;
  referredBy?: string;
  affiliateEarnings: number;
  invitedCount: number;
  locked: boolean;
  savedVouchers: string[];
  checkInStreak: number;
  lastCheckInDate: string | null;
  createdAt: string;
}

export interface UserRecord extends UserPublic {
  passwordHash: string;
  notifications: UserNotification[];
}

export type AccountSegment = 'vip' | 'sale' | 'clean' | 'random';

export interface GameAccountPublic {
  id: string;
  code: string;
  title: string;
  game: string;
  segment: AccountSegment;
  rank: string;
  originalPrice: number;
  price: number;
  flashSale: boolean;
  flashStockLeft?: number;
  flashStockTotal?: number;
  images: string[];
  highlights: string[];
  specs: Record<string, string>;
  cleanInfo: boolean;
  warrantyText: string;
  status: 'available' | 'sold' | 'hidden';
  soldToUserId?: string;
  soldAt?: string;
  createdAt: string;
}

export interface GameAccountRecord extends GameAccountPublic {
  credentials: {
    loginUser: string;
    loginPass: string;
    securityNote: string;
  };
}

export interface PurchasedAccount {
  id: string;
  accountId: string;
  code: string;
  title: string;
  game: string;
  pricePaid: number;
  buyerId: string;
  buyerUsername: string;
  credentials: {
    loginUser: string;
    loginPass: string;
    securityNote: string;
  };
  purchasedAt: string;
}

export type ServiceKind = 'boosting' | 'topup' | 'key';

export interface ServiceAddon {
  id: string;
  label: string;
  price: number;
}

export interface ServicePackage {
  id: string;
  kind: ServiceKind;
  zone: string;
  game: string;
  title: string;
  subtitle: string;
  price: number;
  originalPrice?: number;
  estimatedTime: string;
  image: string;
  requiresPassword: boolean;
  requiresServer: boolean;
  requiresLoginPortal: boolean;
  servers: string[];
  loginPortals: string[];
  addons: ServiceAddon[];
  keyStockCount?: number;
  featured: boolean;
  active: boolean;
}

export interface ServicePackageRecord extends ServicePackage {
  keyStock: string[];
}

export type ServiceOrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled';

export interface ServiceOrder {
  id: string;
  orderCode: string;
  userId: string;
  username: string;
  serviceId: string;
  serviceTitle: string;
  serviceKind: ServiceKind;
  game: string;
  priceOriginal: number;
  discountTotal: number;
  pricePaid: number;
  status: ServiceOrderStatus;
  progress: number;
  estimatedTime: string;
  formData: {
    accountOrUid: string;
    password?: string;
    server?: string;
    loginPortal?: string;
    twoFactorCode?: string;
    contactZalo: string;
    note?: string;
    addons: string[];
  };
  deliveredKey?: string;
  boosterNote?: string;
  reviewed?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TelcoName =
  | 'Zing'
  | 'Garena'
  | 'Viettel'
  | 'Mobifone'
  | 'Vinaphone'
  | 'Vietnamobile'
  | 'Gate'
  | 'Vcoin';

export interface TelcoRate {
  telco: TelcoName;
  discountPercent: number;
  active: boolean;
  accentColor: string;
}

export interface BankAccountConfig {
  id: string;
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountHolder: string;
  branch: string;
  transferPrefix: string;
  active: boolean;
}

export type DepositStatus = 'pending' | 'approved' | 'rejected';

export interface DepositRecord {
  id: string;
  userId: string;
  username: string;
  method: 'card' | 'bank';
  provider: string;
  amount: number;
  receivedAmount: number;
  serial?: string;
  pinMasked?: string;
  transferContent?: string;
  status: DepositStatus;
  rejectReason?: string;
  createdAt: string;
  processedAt?: string;
}

export interface TicketMessage {
  id: string;
  sender: 'user' | 'admin';
  senderName: string;
  content: string;
  createdAt: string;
}

export type TicketStatus = 'open' | 'in_progress' | 'resolved';

export interface SupportTicket {
  id: string;
  ticketCode: string;
  userId: string;
  username: string;
  orderRef: string;
  subject: string;
  category: 'warranty' | 'order' | 'deposit' | 'other';
  status: TicketStatus;
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface VoucherRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
}

export interface WheelPrize {
  id: string;
  label: string;
  type: 'balance' | 'voucher' | 'coins' | 'acc_random';
  value: number;
  voucherCode?: string;
  weight: number;
  color: string;
}

export interface CheckInDay {
  day: number;
  label: string;
  rewardType: 'coins' | 'voucher' | 'free_spin' | 'balance';
  amount: number;
  voucherCode?: string;
}

export interface BannerSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaRoute: string;
  image: string;
  order: number;
  active: boolean;
}

export interface TopReward {
  rank: 1 | 2 | 3;
  weeklyReward: string;
  monthlyReward: string;
}

export interface TopDepositorEntry {
  usernameMasked: string;
  totalAmount: number;
  vipLevel: number;
}

export interface CustomerReview {
  id: string;
  username: string;
  itemLabel: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt: string;
}

export interface LiveDepositFeedItem {
  id: string;
  usernameMasked: string;
  methodLabel: string;
  amount: number;
  status: string;
  createdAt: string;
}

export interface LiveOrderFeedItem {
  id: string;
  usernameMasked: string;
  actionText: string;
  amount: number;
  createdAt: string;
}

export interface WelcomePopupConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  content: string;
  image: string;
  ctaLabel: string;
  ctaRoute: string;
}

export interface ContactLinksConfig {
  messenger: string;
  zalo: string;
  discord: string;
  hotline: string;
  telegram: string;
  workingHours: string;
}

export interface BrandingConfig {
  shopName: string;
  slogan: string;
  logoText: string;
  footerDescription: string;
  warrantyCommitment: string;
  marqueeItems: string[];
}

export interface FlashSaleConfig {
  active: boolean;
  title: string;
  endsAt: string;
}

export interface MaintenanceConfig {
  enabled: boolean;
  title: string;
  reason: string;
  estimatedEnd: string;
  progressPercent: number;
}

export interface SystemConfig {
  showLiveFeeds: boolean;
  showLiveToast: boolean;
  wheelSpinCost: number;
  defaultAffiliateRate: number;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface BootstrapPayload {
  maintenanceOnly?: boolean;
  version: number;
  brand: BrandingConfig;
  contact: ContactLinksConfig;
  maintenance: MaintenanceConfig;
  system: SystemConfig;
  user: UserPublic | null;
  notifications: UserNotification[];
  banners?: BannerSlide[];
  flashSale?: FlashSaleConfig;
  welcomePopup?: WelcomePopupConfig;
  accounts?: GameAccountPublic[];
  services?: ServicePackage[];
  telcoRates?: TelcoRate[];
  banks?: BankAccountConfig[];
  vouchers?: VoucherRecord[];
  wheelPrizes?: WheelPrize[];
  checkInRewards?: CheckInDay[];
  topRewards?: TopReward[];
  topWeekly?: TopDepositorEntry[];
  topMonthly?: TopDepositorEntry[];
  reviews?: CustomerReview[];
  liveDeposits?: LiveDepositFeedItem[];
  liveOrders?: LiveOrderFeedItem[];
  stats?: {
    members: number;
    transactions: number;
    satisfaction: number;
  };
  myPurchasedAccounts?: PurchasedAccount[];
  myOrders?: ServiceOrder[];
  myDeposits?: DepositRecord[];
  myBalanceLogs?: BalanceLog[];
  myTickets?: SupportTicket[];
}

export interface AdminStatePayload {
  users: UserPublic[];
  accounts: GameAccountRecord[];
  services: ServicePackageRecord[];
  orders: ServiceOrder[];
  deposits: DepositRecord[];
  telcoRates: TelcoRate[];
  banks: BankAccountConfig[];
  tickets: SupportTicket[];
  banners: BannerSlide[];
  flashSale: FlashSaleConfig;
  welcomePopup: WelcomePopupConfig;
  topRewards: TopReward[];
  reviews: CustomerReview[];
  vouchers: VoucherRecord[];
  wheelPrizes: WheelPrize[];
  checkInRewards: CheckInDay[];
  brand: BrandingConfig;
  contact: ContactLinksConfig;
  maintenance: MaintenanceConfig;
  system: SystemConfig;
  auditLogs: AuditLogEntry[];
  kpis: {
    revenueToday: number;
    revenueMonth: number;
    totalMembers: number;
    pendingOrders: number;
    pendingTickets: number;
    pendingDeposits: number;
    revenueSeries: { label: string; value: number }[];
  };
}

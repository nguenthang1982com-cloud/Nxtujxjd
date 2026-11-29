import { motion } from 'motion/react';
import { AdminTopBar } from './components/AdminTopBar';
import { FloatingContact } from './components/FloatingContact';
import { Footer } from './components/Footer';
import { MaintenanceView } from './components/MaintenanceView';
import { Navbar } from './components/Navbar';
import { StealthAdminModal } from './components/StealthAdminModal';
import { ToastLayer } from './components/ToastLayer';
import { WelcomePopup } from './components/WelcomePopup';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountDetailPage } from './pages/AccountDetailPage';
import { AccountsPage } from './pages/AccountsPage';
import { AuthPage } from './pages/AuthPage';
import {
  AffiliatePage,
  CheckInPage,
  MiniGamePage,
  SupportPage,
  VoucherHuntPage,
} from './pages/EcosystemPages';
import { HomePage } from './pages/HomePage';
import { ProfilePage } from './pages/ProfilePage';
import { ServicesPage } from './pages/ServicesPage';
import { TopUpPage } from './pages/TopUpPage';
import { AdminLayout } from './pages/admin/AdminLayout';

function AppShell() {
  const { data, loading, route } = useStore();

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-[#090B10] flex flex-col">
        <div className="h-16 border-b border-white/8 bg-[#090B10]/90" />
        <div className="max-w-[1440px] w-full mx-auto px-4 lg:px-6 py-8 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 h-[440px] rounded-2xl bg-white/[0.04] animate-pulse" />
            <div className="lg:col-span-4 h-[440px] rounded-2xl bg-white/[0.04] animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-72 rounded-xl bg-white/[0.04] animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Maintenance Gate for Visitors & Non-Admins (Admin bypasses 100%)
  if (data?.maintenanceOnly) {
    return (
      <>
        <MaintenanceView />
        <StealthAdminModal />
        <ToastLayer />
      </>
    );
  }

  // Dedicated Enterprise Admin Panel
  const basePath = route.split('?')[0];
  if (basePath.startsWith('/admin') && data?.user?.role === 'admin') {
    return (
      <>
        <AdminTopBar />
        <AdminLayout />
        <ToastLayer />
      </>
    );
  }

  const renderCustomerPage = () => {
    if (basePath === '/' || basePath === '') return <HomePage />;
    if (basePath === '/login') return <AuthPage mode="login" />;
    if (basePath === '/register') return <AuthPage mode="register" />;
    if (basePath === '/accounts') return <AccountsPage />;
    if (basePath.startsWith('/account/')) {
      const id = basePath.replace('/account/', '').trim();
      return <AccountDetailPage accountId={id} />;
    }
    if (basePath === '/boosting') return <ServicesPage mode="boosting" />;
    if (basePath === '/topup-game') return <ServicesPage mode="topup-game" />;
    if (basePath === '/topup') return <TopUpPage />;
    if (basePath === '/profile') return <ProfilePage />;
    if (basePath === '/checkin') return <CheckInPage />;
    if (basePath === '/affiliate') return <AffiliatePage />;
    if (basePath === '/support') return <SupportPage />;
    if (basePath === '/minigame') return <MiniGamePage />;
    if (basePath === '/vouchers') return <VoucherHuntPage />;
    return <HomePage />;
  };

  const hasMaintenanceBar = Boolean(data?.user?.role === 'admin' && data?.maintenance.enabled);

  return (
    <div className="min-h-screen bg-[#090B10] text-[#F4F6FA] flex flex-col">
      <AdminTopBar />
      <Navbar />

      <main className={`flex-1 ${hasMaintenanceBar ? 'pt-[120px]' : 'pt-20'}`}>
        <motion.div
          key={basePath}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderCustomerPage()}
        </motion.div>
      </main>

      <Footer />
      <WelcomePopup />
      <FloatingContact />
      <StealthAdminModal />
      <ToastLayer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}

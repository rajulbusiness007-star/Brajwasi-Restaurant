import { SiteProvider, useSite } from './context/SiteContext';
import { SchemaProvider } from './components/SchemaProvider';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { AboutPage } from './pages/AboutPage';
import { GalleryPage } from './pages/GalleryPage';
import { ReservationsPage } from './pages/ReservationsPage';
import { OrderPage } from './pages/OrderPage';
import { ContactPage } from './pages/ContactPage';
import { FaqPage } from './pages/FaqPage';
import { PrivacyPage, TermsPage } from './pages/LegalPages';
import { AdminPage } from './pages/AdminPage';

function PageRouter() {
  const { currentPath, navigate } = useSite();

  switch (currentPath) {
    case '/':
      return <HomePage />;
    case '/menu':
      return <MenuPage />;
    case '/about':
      return <AboutPage />;
    case '/gallery':
      return <GalleryPage />;
    case '/reservations':
      return <ReservationsPage />;
    case '/order':
      return <OrderPage />;
    case '/contact':
      return <ContactPage />;
    case '/faq':
      return <FaqPage />;
    case '/privacy':
      return <PrivacyPage />;
    case '/terms':
      return <TermsPage />;
    case '/admin':
      return <AdminPage />;
    default:
      return (
        <div className="max-w-xl mx-auto px-4 pt-16 text-center space-y-5">
          <div className="glass-surface rounded-[32px] p-10 space-y-4">
            <h1 className="font-display text-3xl font-bold text-[#161614]">Page Not Found</h1>
            <p className="text-sm text-[#57534E]">
              The page you requested could not be found.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-6 py-3 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold"
            >
              Return Home
            </button>
          </div>
        </div>
      );
  }
}

export default function App() {
  return (
    <SiteProvider>
      <SchemaProvider>
        <Layout>
          <PageRouter />
        </Layout>
      </SchemaProvider>
    </SiteProvider>
  );
}

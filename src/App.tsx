import { ErrorBoundary } from './components/ErrorBoundary';
import { SiteProvider } from './context/SiteContext';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { CausesPage } from './pages/CausesPage';
import { GalleryPage } from './pages/GalleryPage';
import { BlogPage } from './pages/BlogPage';
import { DonatePage } from './pages/DonatePage';
import { VolunteerPage } from './pages/VolunteerPage';
import { TransparencyPage } from './pages/TransparencyPage';
import { ContactPage } from './pages/ContactPage';
import { DonorDashboardPage } from './pages/DonorDashboardPage';
import { AdminPage } from './pages/AdminPage';

function resolveCurrentPage(): string {
  if (typeof document !== 'undefined') {
    const declared = document.documentElement.dataset.page;
    if (declared) return declared;
  }
  if (typeof window !== 'undefined') {
    const path = window.location.pathname.toLowerCase();
    if (path.endsWith('/about.html')) return 'about';
    if (path.endsWith('/causes.html')) return 'causes';
    if (path.endsWith('/gallery.html')) return 'gallery';
    if (path.endsWith('/blog.html')) return 'blog';
    if (path.endsWith('/donate.html')) return 'donate';
    if (path.endsWith('/volunteer.html')) return 'volunteer';
    if (path.endsWith('/transparency.html')) return 'transparency';
    if (path.endsWith('/contact.html')) return 'contact';
    if (path.endsWith('/donor-dashboard.html')) return 'donor-dashboard';
    if (path.endsWith('/admin.html')) return 'admin';
  }
  return 'home';
}

export default function App() {
  const page = resolveCurrentPage();

  const renderPage = () => {
    switch (page) {
      case 'about':
        return <AboutPage />;
      case 'causes':
        return <CausesPage />;
      case 'gallery':
        return <GalleryPage />;
      case 'blog':
        return <BlogPage />;
      case 'donate':
        return <DonatePage />;
      case 'volunteer':
        return <VolunteerPage />;
      case 'transparency':
        return <TransparencyPage />;
      case 'contact':
        return <ContactPage />;
      case 'donor-dashboard':
        return <DonorDashboardPage />;
      case 'admin':
        return <AdminPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <ErrorBoundary>
      <SiteProvider>{renderPage()}</SiteProvider>
    </ErrorBoundary>
  );
}

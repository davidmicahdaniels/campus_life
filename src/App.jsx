import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { ConfirmProvider } from './components/modals/Modal';
import AppRoutes from './routes';
import WakeBanner from './components/common/WakeBanner';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <NotificationsProvider>
              <ConfirmProvider>
                <AppRoutes />
                <WakeBanner />
              </ConfirmProvider>
            </NotificationsProvider>
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

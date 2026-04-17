import { useEffect, useState, lazy, Suspense } from 'react';
import { Toaster } from 'react-hot-toast';
import ErrorBoundary from './components/ErrorBoundary';
import SplashScreen from './components/SplashScreen';
import { useAuthStore } from './store/useAuthStore';

const LoginScreen = lazy(() => import('./components/LoginScreen'));
const RegisterScreen = lazy(() => import('./components/RegisterScreen'));
const ProfileScreen = lazy(() => import('./components/ProfileScreen'));
const MapScreen = lazy(() => import('./components/MapScreen'));
const AdminPanel = lazy(() => import('./components/AdminPanel'));

function ScreenFallback() {
  return (
    <div className="flex h-[100dvh] w-screen items-center justify-center bg-gray-950">
      <div className="h-6 w-6 animate-spin rounded-full border-[2.5px] border-white/[0.06] border-t-blue-500" />
    </div>
  );
}

export default function App() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const currentScreen = useAuthStore((s) => s.currentScreen);
  const restoreSession = useAuthStore((s) => s.restoreSession);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    restoreSession().finally(() => {
      setTimeout(() => setIsReady(true), 600);
    });
  }, [restoreSession]);

  if (!isReady) {
    return <SplashScreen />;
  }

  return (
    <ErrorBoundary>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 2500,
          style: {
            background: 'rgba(17, 24, 39, 0.95)',
            color: '#f9fafb',
            border: '1px solid rgba(255, 255, 255, 0.04)',
            borderRadius: '16px',
            fontSize: '13px',
            fontWeight: '600',
            padding: '12px 18px',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.02)',
          },
          success: {
            iconTheme: { primary: '#10b981', secondary: '#fff' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: '#fff' },
          },
        }}
      />
      <Suspense fallback={<ScreenFallback />}>
        {!isAuthenticated && currentScreen === 'login' && <LoginScreen />}
        {!isAuthenticated && currentScreen === 'register' && <RegisterScreen />}
        {isAuthenticated && currentScreen === 'map' && <MapScreen />}
        {isAuthenticated && currentScreen === 'profile' && <ProfileScreen />}
        {isAuthenticated && currentScreen === 'admin' && <AdminPanel />}
      </Suspense>
    </ErrorBoundary>
  );
}

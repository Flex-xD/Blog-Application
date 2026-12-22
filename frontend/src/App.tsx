import { lazy, Suspense, useEffect, type JSX } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import WithAuth from './pages/AUTH/AuthComponents/WithAuthWrapper';
import { useAppStore } from './store';
import { getUserData } from './api/auth';

const HomePage = lazy(() => import('./pages/Home'));
const Auth = lazy(() => import('./pages/AUTH'));
const UserProfilePage = lazy(() =>
  import('./pages/PROFILE').then((module) => ({ default: module.UserProfilePage }))
);
const PublicProfilePage = lazy(() =>
  import('./pages/PROFILE/PublicProfile').then((module) => ({ default: module.PublicProfilePage }))
);
const Feed = lazy(() => import('./pages/FEED'));
const Social = lazy(() => import('./pages/Social'));
const PostPage = lazy(() => import('./pages/POST'));

interface IRoute {
  path: string;
  isPrivate: boolean;
  redirectTo: string;
  element: JSX.Element;
  redirectIfAuthenticated?: boolean;
}

const LoadingScreen = () => (
  <div className="flex min-h-screen items-center justify-center">
    <div
      role="status"
      aria-label="Loading"
      className="size-8 animate-spin rounded-full border-2 border-border border-t-foreground"
    />
  </div>
);

const App = () => {
  const { isHydrated } = useAppStore();

  const routes: IRoute[] = [
    {
      path: '/',
      isPrivate: false,
      redirectTo: '/feed',
      element: <HomePage />,
      redirectIfAuthenticated: false
    },
    {
      path: '/auth',
      isPrivate: false,
      redirectTo: '/feed',
      element: <Auth />,
      redirectIfAuthenticated: true
    },
    {
      path: '/profile',
      isPrivate: true,
      redirectTo: '/auth',
      element: <UserProfilePage />
    },
    {
      path: '/u/:id',
      isPrivate: false,
      redirectTo: '/auth',
      element: <PublicProfilePage />
    },
    {
      path: '/feed',
      isPrivate: true,
      redirectTo: '/auth',
      element: <Feed />
    },
    {
      path: '/social',
      isPrivate: true,
      redirectTo: '/auth',
      element: <Social />
    },
    {
      path: '/blog/:id',
      isPrivate: false,
      redirectTo: '/auth',
      element: <PostPage />
    },
  ];

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        await getUserData();
        useAppStore.getState().setIsAuthenticated(true);
      } catch (error) {
        useAppStore.getState().setIsAuthenticated(false);
      } finally {
        useAppStore.getState().setHydrated(true);
      }
    };

    initializeAuth();
  }, []);

  if (!isHydrated) {
    return <LoadingScreen />;
  }

  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          {routes.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={
                <WithAuth
                  isPrivate={route.isPrivate}
                  redirectTo={route.redirectTo}
                  redirectIfAuthenticated={route.redirectIfAuthenticated}
                >
                  {route.element}
                </WithAuth>
              }
            />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;

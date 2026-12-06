import { useEffect, type JSX } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/Home';
import Auth from './pages/AUTH';
import { UserProfilePage } from './pages/PROFILE';
import { PublicProfilePage } from './pages/PROFILE/PublicProfile';
import Feed from './pages/FEED';
import Social from './pages/Social';
import PostPage from './pages/POST';
import WithAuth from './pages/AUTH/AuthComponents/WithAuthWrapper';
import { useAppStore } from './store';
import apiClient from './utility/axiosClient';
import { AUTH_ENDPOINTS } from './constants/constants';

interface IRoute {
  path: string;
  isPrivate: boolean;
  redirectTo: string;
  element: JSX.Element;
  redirectIfAuthenticated?: boolean;
}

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
      redirectIfAuthenticated: false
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
        // The auth token now lives in an httpOnly cookie, which JavaScript cannot
        // read. Ask the API instead: a valid cookie returns the user, otherwise 401.
        await apiClient.get(AUTH_ENDPOINTS.GET_USER_DATA);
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
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div
          role="status"
          aria-label="Loading"
          className="size-8 animate-spin rounded-full border-2 border-border border-t-foreground"
        />
      </div>
    );
  }

  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
};

export default App;

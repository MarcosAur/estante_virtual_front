import axios from 'axios';

let routerInstance: any = null;

export function setApiRouter(router: any) {
  routerInstance = router;
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');

      const currentPath = window.location.pathname;
      const baseUrl = import.meta.env.BASE_URL || '/';
      const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
      const loginUrl = `${cleanBase}/login?session_expired=1`;

      const isAuthPath =
        currentPath.endsWith('/login') ||
        currentPath.endsWith('/registro') ||
        currentPath === `${cleanBase}/login` ||
        currentPath === `${cleanBase}/registro`;

      const currentRouteName = routerInstance?.currentRoute?.value?.name;
      const isAuthRoute = isAuthPath || currentRouteName === 'login' || currentRouteName === 'register';

      if (!isAuthRoute) {
        if (routerInstance?.push) {
          try {
            await routerInstance.push({
              name: 'login',
              query: { session_expired: '1' },
            });
            return Promise.reject(error);
          } catch {
            // Fallback para window.location caso a navegação do router falhe
          }
        }
        window.location.href = loginUrl;
      }
    }
    return Promise.reject(error);
  }
);

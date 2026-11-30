import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiClient, setApiRouter } from '../client';
import { useGlobalLoading, resetGlobalLoading } from '@/composables/useGlobalLoading';

describe('apiClient authentication & token expiration handling', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    localStorage.clear();
    resetGlobalLoading();
    vi.restoreAllMocks();

    delete (window as any).location;
    window.location = {
      ...originalLocation,
      pathname: '/estante',
      href: 'https://example.com/estante_virtual_front/estante',
    } as any;
  });

  afterEach(() => {
    (window as any).location = originalLocation;
    setApiRouter(null);
  });

  it('attaches Bearer token to request headers if present in localStorage', async () => {
    localStorage.setItem('auth_token', 'valid-test-token');

    // Test the request interceptor directly
    const interceptor = (apiClient.interceptors.request as any).handlers[0].fulfilled;
    const config = { headers: {} as any };
    const result = interceptor(config);

    expect(result.headers.Authorization).toBe('Bearer valid-test-token');
  });

  it('clears localStorage and redirects via router on 401 Unauthorized', async () => {
    localStorage.setItem('auth_token', 'expired-token');
    localStorage.setItem('auth_user', JSON.stringify({ name: 'User' }));

    const pushMock = vi.fn().mockResolvedValue(true);
    const mockRouter = {
      currentRoute: { value: { name: 'shelf' } },
      push: pushMock,
    };
    setApiRouter(mockRouter);

    const errorInterceptor = (apiClient.interceptors.response as any).handlers[0].rejected;
    const mock401Error = {
      response: { status: 401 },
    };

    await expect(errorInterceptor(mock401Error)).rejects.toEqual(mock401Error);

    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(localStorage.getItem('auth_user')).toBeNull();
    expect(pushMock).toHaveBeenCalledWith({
      name: 'login',
      query: { session_expired: '1' },
    });
  });

  it('does not trigger redirect if already on login or register route', async () => {
    localStorage.setItem('auth_token', 'expired-token');

    const pushMock = vi.fn();
    const mockRouter = {
      currentRoute: { value: { name: 'login' } },
      push: pushMock,
    };
    setApiRouter(mockRouter);

    const errorInterceptor = (apiClient.interceptors.response as any).handlers[0].rejected;
    const mock401Error = {
      response: { status: 401 },
    };

    await expect(errorInterceptor(mock401Error)).rejects.toEqual(mock401Error);

    expect(pushMock).not.toHaveBeenCalled();
  });

  it('falls back to BASE_URL-aware window.location when router is not set', async () => {
    localStorage.setItem('auth_token', 'expired-token');
    setApiRouter(null);

    window.location.pathname = '/estante_virtual_front/estante';

    const errorInterceptor = (apiClient.interceptors.response as any).handlers[0].rejected;
    const mock401Error = {
      response: { status: 401 },
    };

    await expect(errorInterceptor(mock401Error)).rejects.toEqual(mock401Error);

    const baseUrl = import.meta.env.BASE_URL || '/';
    const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    expect(window.location.href).toBe(`${cleanBase}/login?session_expired=1`);
  });
});

describe('apiClient global mutation loading interceptors', () => {
  beforeEach(() => {
    resetGlobalLoading();
  });

  afterEach(() => {
    resetGlobalLoading();
  });

  it('activates global loading on POST/PUT/PATCH/DELETE and clears on response', async () => {
    const { isGlobalLoading, globalLoadingMessage } = useGlobalLoading();
    const reqFulfilled = (apiClient.interceptors.request as any).handlers[1].fulfilled;
    const resFulfilled = (apiClient.interceptors.response as any).handlers[1].fulfilled;

    const postConfig = { method: 'post', url: '/movies', headers: {} as any };
    reqFulfilled(postConfig);
    expect(isGlobalLoading.value).toBe(true);
    expect(globalLoadingMessage.value).toBe('Salvando filme...');

    resFulfilled({ config: postConfig, data: {} });
    expect(isGlobalLoading.value).toBe(false);
  });

  it('clears global loading safely when a tracked mutating request fails', async () => {
    const { isGlobalLoading, activeRequests } = useGlobalLoading();
    const reqFulfilled = (apiClient.interceptors.request as any).handlers[1].fulfilled;
    const resRejected = (apiClient.interceptors.response as any).handlers[1].rejected;

    const uploadConfig = { method: 'post', url: '/movies/1/poster', headers: {} as any };
    reqFulfilled(uploadConfig);
    expect(isGlobalLoading.value).toBe(true);

    const mockErr = { config: uploadConfig, response: { status: 422 } };
    await expect(resRejected(mockErr)).rejects.toEqual(mockErr);
    expect(isGlobalLoading.value).toBe(false);
    expect(activeRequests.value).toBe(0);

    // Calling rejected again with same config must be idempotent
    await expect(resRejected(mockErr)).rejects.toEqual(mockErr);
    expect(activeRequests.value).toBe(0);
  });

  it('does not activate global loading for GET requests or skipGlobalLoading=true', () => {
    const { isGlobalLoading } = useGlobalLoading();
    const reqFulfilled = (apiClient.interceptors.request as any).handlers[1].fulfilled;

    reqFulfilled({ method: 'get', url: '/movies', headers: {} as any });
    expect(isGlobalLoading.value).toBe(false);

    reqFulfilled({ method: 'post', url: '/auth/refresh', skipGlobalLoading: true, headers: {} as any });
    expect(isGlobalLoading.value).toBe(false);
  });
});

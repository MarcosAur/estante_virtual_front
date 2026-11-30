import { describe, it, expect, beforeEach } from 'vitest';
import {
  useGlobalLoading,
  isMutatingMethod,
  resolveLoadingMessage,
  resetGlobalLoading,
} from '../useGlobalLoading';

describe('useGlobalLoading composable', () => {
  beforeEach(() => {
    resetGlobalLoading();
  });

  it('tracks nested/concurrent mutations with reference counting and never goes negative', () => {
    const { isGlobalLoading, activeRequests, globalLoadingMessage, startGlobalLoading, stopGlobalLoading } =
      useGlobalLoading();

    expect(isGlobalLoading.value).toBe(false);
    expect(activeRequests.value).toBe(0);

    startGlobalLoading('Salvando filme...');
    expect(isGlobalLoading.value).toBe(true);
    expect(activeRequests.value).toBe(1);
    expect(globalLoadingMessage.value).toBe('Salvando filme...');

    startGlobalLoading('Enviando pôster...');
    expect(activeRequests.value).toBe(2);
    expect(globalLoadingMessage.value).toBe('Enviando pôster...');

    stopGlobalLoading();
    expect(isGlobalLoading.value).toBe(true);
    expect(activeRequests.value).toBe(1);
    expect(globalLoadingMessage.value).toBe('Salvando filme...');

    stopGlobalLoading();
    expect(isGlobalLoading.value).toBe(false);
    expect(activeRequests.value).toBe(0);

    // Extra stop calls must never result in negative counts
    stopGlobalLoading();
    expect(activeRequests.value).toBe(0);
    expect(isGlobalLoading.value).toBe(false);
  });

  it('cleans up loading state in withGlobalLoading even when the action throws', async () => {
    const { isGlobalLoading, activeRequests, withGlobalLoading } = useGlobalLoading();

    await expect(
      withGlobalLoading(async () => {
        expect(isGlobalLoading.value).toBe(true);
        throw new Error('Falha de rede simulada');
      }, 'Processando...')
    ).rejects.toThrow('Falha de rede simulada');

    expect(isGlobalLoading.value).toBe(false);
    expect(activeRequests.value).toBe(0);
  });

  it('identifies mutating HTTP methods accurately', () => {
    expect(isMutatingMethod('post')).toBe(true);
    expect(isMutatingMethod('POST')).toBe(true);
    expect(isMutatingMethod('put')).toBe(true);
    expect(isMutatingMethod('patch')).toBe(true);
    expect(isMutatingMethod('delete')).toBe(true);

    expect(isMutatingMethod('GET')).toBe(false);
    expect(isMutatingMethod('get')).toBe(false);
    expect(isMutatingMethod('HEAD')).toBe(false);
    expect(isMutatingMethod(undefined)).toBe(false);
  });

  it('resolves contextual messages for API endpoints', () => {
    expect(resolveLoadingMessage('POST', '/movies')).toBe('Salvando filme...');
    expect(resolveLoadingMessage('POST', '/movies/123/poster')).toBe('Enviando pôster...');
    expect(resolveLoadingMessage('DELETE', '/movies/123/poster')).toBe('Removendo pôster...');
    expect(resolveLoadingMessage('POST', '/books/123/cover')).toBe('Enviando capa...');
    expect(resolveLoadingMessage('POST', '/suggestions')).toBe('Gerando sugestões com IA...');
    expect(resolveLoadingMessage('POST', '/auth/login')).toBe('Entrando...');
    expect(resolveLoadingMessage('POST', '/unknown')).toBe('Enviando dados para o servidor...');
  });
});

import { computed, ref } from 'vue';

const DEFAULT_LOADING_MESSAGE = 'Enviando dados para o servidor...';
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const activeRequests = ref(0);
const messageStack = ref<string[]>([]);

export const isGlobalLoading = computed(() => activeRequests.value > 0);
export const globalLoadingMessage = computed(
  () => messageStack.value[messageStack.value.length - 1] || DEFAULT_LOADING_MESSAGE
);

/**
 * Checks whether an HTTP method represents a mutating request that sends or modifies data.
 */
export function isMutatingMethod(method?: string): boolean {
  if (!method) return false;
  return MUTATING_METHODS.has(method.toUpperCase());
}

/**
 * Resolves a human-friendly Portuguese status message for an in-flight API mutation.
 */
export function resolveLoadingMessage(method?: string, url?: string): string {
  const normalizedMethod = (method || '').toUpperCase();
  const normalizedUrl = (url || '').toLowerCase();

  if (normalizedUrl.includes('/poster')) {
    return normalizedMethod === 'DELETE' ? 'Removendo pôster...' : 'Enviando pôster...';
  }
  if (normalizedUrl.includes('/cover')) {
    return normalizedMethod === 'DELETE' ? 'Removendo capa...' : 'Enviando capa...';
  }
  if (normalizedUrl.includes('/movies')) {
    if (normalizedMethod === 'DELETE') return 'Excluindo filme...';
    if (normalizedUrl.includes('/review')) return 'Salvando avaliação do filme...';
    if (normalizedUrl.includes('/status')) return 'Atualizando status do filme...';
    return normalizedMethod === 'POST' ? 'Salvando filme...' : 'Atualizando filme...';
  }
  if (normalizedUrl.includes('/books')) {
    if (normalizedMethod === 'DELETE') return 'Excluindo livro...';
    if (normalizedUrl.includes('/review')) return 'Salvando resenha...';
    if (normalizedUrl.includes('/progress')) return 'Atualizando progresso de leitura...';
    return normalizedMethod === 'POST' ? 'Salvando livro...' : 'Atualizando livro...';
  }
  if (normalizedUrl.includes('/writings')) {
    if (normalizedMethod === 'DELETE') return 'Excluindo escrita...';
    return normalizedMethod === 'POST' ? 'Salvando escrita...' : 'Atualizando escrita...';
  }
  if (normalizedUrl.includes('/suggestions') || normalizedUrl.includes('/suggested-media')) {
    if (normalizedUrl.includes('/import')) return 'Importando para a estante...';
    if (normalizedUrl.includes('/reject')) return 'Processando rejeição...';
    return 'Gerando sugestões com IA...';
  }
  if (normalizedUrl.includes('/tags')) {
    return normalizedMethod === 'DELETE' ? 'Excluindo tag...' : 'Criando tag...';
  }
  if (normalizedUrl.includes('/auth/login')) return 'Entrando...';
  if (normalizedUrl.includes('/auth/register')) return 'Criando conta...';
  if (normalizedUrl.includes('/auth/logout')) return 'Encerrando sessão...';
  if (normalizedUrl.includes('/me')) {
    return normalizedMethod === 'DELETE' ? 'Excluindo conta...' : 'Atualizando perfil...';
  }

  return DEFAULT_LOADING_MESSAGE;
}

/**
 * Increments the active global mutation counter and pushes a status message.
 */
export function startGlobalLoading(message = DEFAULT_LOADING_MESSAGE): void {
  activeRequests.value += 1;
  messageStack.value.push(message);
}

/**
 * Decrements the active global mutation counter safely without ever going negative.
 */
export function stopGlobalLoading(): void {
  activeRequests.value = Math.max(0, activeRequests.value - 1);
  if (messageStack.value.length > 0) {
    messageStack.value.pop();
  }
  if (activeRequests.value === 0) {
    messageStack.value = [];
  }
}

/**
 * Wraps an asynchronous mutation flow with the global blocking loading state.
 * Guarantees cleanup via try/finally even if an error is thrown.
 */
export async function withGlobalLoading<T>(
  action: () => Promise<T>,
  message = DEFAULT_LOADING_MESSAGE
): Promise<T> {
  startGlobalLoading(message);
  try {
    return await action();
  } finally {
    stopGlobalLoading();
  }
}

/**
 * Resets global loading state (intended for tests or recovery).
 */
export function resetGlobalLoading(): void {
  activeRequests.value = 0;
  messageStack.value = [];
}

/**
 * Composable exposing reactive global loading state and helpers.
 */
export function useGlobalLoading() {
  return {
    isGlobalLoading,
    globalLoadingMessage,
    activeRequests,
    startGlobalLoading,
    stopGlobalLoading,
    withGlobalLoading,
    resetGlobalLoading,
  };
}

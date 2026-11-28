import { computed, ref, type ComputedRef, type Ref } from 'vue'
import type {
  AuthMessageResponse,
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
  SessionUser,
} from '#shared/schemas/auth.schema'
import type { ApiItemResponse } from '#shared/types/domain'

import { DASHBOARD_CACHE_KEY, DASHBOARD_DIRTY_STATE_KEY } from './useDashboard'
import { useOfflineStorage } from './useOfflineStorage'

export interface AuthSessionState {
  user: Ref<SessionUser | null>
  hasLoadedSession: Ref<boolean>
  sessionOfflineFallback: Ref<boolean>
  isAuthenticated: ComputedRef<boolean>
  fetchSession: (force?: boolean) => Promise<SessionUser | null>
  login: (payload: LoginInput) => Promise<SessionUser>
  logout: () => Promise<void>
  requestPasswordReset: (payload: ForgotPasswordInput) => Promise<string>
  confirmPasswordReset: (payload: ResetPasswordInput) => Promise<string>
  setSessionUser: (nextUser: SessionUser | null) => void
  clearSessionState: () => void
}

interface FetchErrorShape {
  statusCode?: unknown
  status?: unknown
  data?: {
    message?: unknown
    data?: {
      message?: unknown
    }
  }
  message?: unknown
}

function pickNonEmptyString(value: unknown, allowBracketPrefix = true): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const trimmed = value.trim()
  if (trimmed.length === 0) {
    return null
  }
  if (!allowBracketPrefix && trimmed.startsWith('[')) {
    return null
  }
  return value
}

function isOfflineNetworkFailure(candidate: FetchErrorShape): boolean {
  const status = candidate.statusCode ?? candidate.status
  if (status !== undefined) {
    return false
  }
  return typeof navigator !== 'undefined' && !navigator.onLine
}

/**
 * Extrai mensagem de erro legível em pt-BR retornada pelos endpoints HTTP sem vazar prefixos técnicos.
 */
export function extractAuthErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') {
    return fallback
  }

  const candidate = error as FetchErrorShape
  const serverMessage =
    pickNonEmptyString(candidate.data?.message) ?? pickNonEmptyString(candidate.data?.data?.message)
  if (serverMessage) {
    return serverMessage
  }
  if (isOfflineNetworkFailure(candidate)) {
    return 'Sem conexão com a internet. Verifique seu sinal e tente novamente.'
  }

  return pickNonEmptyString(candidate.message, false) ?? fallback
}

function createAuthStateRefs(): {
  user: Ref<SessionUser | null>
  hasLoadedSession: Ref<boolean>
  sessionOfflineFallback: Ref<boolean>
} {
  if (typeof useState === 'function') {
    return {
      user: useState<SessionUser | null>('auth:user', () => null),
      hasLoadedSession: useState<boolean>('auth:loaded', () => false),
      sessionOfflineFallback: useState<boolean>('auth:offline-fallback', () => false),
    }
  }

  return {
    user: ref<SessionUser | null>(null),
    hasLoadedSession: ref<boolean>(false),
    sessionOfflineFallback: ref<boolean>(false),
  }
}

function resolveRequestFetcher(): typeof $fetch {
  if (typeof useRequestFetch === 'function') {
    return useRequestFetch()
  }
  return $fetch
}

function invalidateTelemetryCache(): void {
  if (typeof useState === 'function') {
    useState<boolean>(DASHBOARD_DIRTY_STATE_KEY, () => false).value = false
    useState<boolean>('estrada-expenses-dirty', () => false).value = false
  }
  if (typeof clearNuxtData === 'function') {
    clearNuxtData('telemetry-sync-health')
    clearNuxtData('driver-settings')
    clearNuxtData('trips-list')
    clearNuxtData('expenses-ledger')
    clearNuxtData(DASHBOARD_CACHE_KEY)
    clearNuxtData('print-report-summary')
    clearNuxtData('print-report-trips')
    clearNuxtData('print-report-expenses')
  }
}

async function requestPasswordReset(payload: ForgotPasswordInput): Promise<string> {
  const response = await $fetch<AuthMessageResponse>('/api/auth/forgot-password', {
    method: 'POST',
    body: payload,
  })
  return response.message
}

async function confirmPasswordReset(payload: ResetPasswordInput): Promise<string> {
  const response = await $fetch<AuthMessageResponse>('/api/auth/reset-password', {
    method: 'POST',
    body: payload,
  })
  return response.message
}

interface SetSessionOptions {
  offlineFallbackRef?: Ref<boolean>
  isFallback?: boolean
}

function setSessionUser(
  user: Ref<SessionUser | null>,
  hasLoadedSession: Ref<boolean>,
  nextUser: SessionUser | null,
  options: SetSessionOptions = {},
): void {
  const isFallback = options.isFallback ?? false
  user.value = nextUser
  hasLoadedSession.value = true
  if (options.offlineFallbackRef) {
    options.offlineFallbackRef.value = isFallback
  }
  if (import.meta.client) {
    const storage = useOfflineStorage()
    if (nextUser && !isFallback) {
      void storage.saveSessionSnapshot(nextUser)
    } else if (!nextUser) {
      void storage.clearSessionSnapshot()
    }
  }
}

function isUnauthorizedHttpError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false
  }
  const candidate = error as FetchErrorShape
  const status = candidate.statusCode ?? candidate.status
  return status === 401 || status === 403
}

async function performLogin(
  user: Ref<SessionUser | null>,
  hasLoadedSession: Ref<boolean>,
  offlineFallbackRef: Ref<boolean>,
  payload: LoginInput,
): Promise<SessionUser> {
  const response = await $fetch<ApiItemResponse<SessionUser>>('/api/auth/login', {
    method: 'POST',
    body: payload,
  })
  setSessionUser(user, hasLoadedSession, response.data, { offlineFallbackRef, isFallback: false })
  invalidateTelemetryCache()
  if (typeof refreshNuxtData === 'function') {
    await refreshNuxtData(DASHBOARD_CACHE_KEY)
  }
  return response.data
}

async function performLogout(
  user: Ref<SessionUser | null>,
  hasLoadedSession: Ref<boolean>,
  offlineFallbackRef: Ref<boolean>,
): Promise<void> {
  try {
    await $fetch('/api/auth/logout', { method: 'POST' })
  } finally {
    setSessionUser(user, hasLoadedSession, null, { offlineFallbackRef, isFallback: false })
    invalidateTelemetryCache()
  }
}

async function performFetchSession(
  user: Ref<SessionUser | null>,
  hasLoadedSession: Ref<boolean>,
  offlineFallbackRef: Ref<boolean>,
  force = false,
): Promise<SessionUser | null> {
  if (!force && hasLoadedSession.value) {
    return user.value
  }
  const requestFetch = resolveRequestFetcher()
  try {
    const response = await requestFetch<ApiItemResponse<SessionUser>>('/api/auth/me')
    setSessionUser(user, hasLoadedSession, response.data, {
      offlineFallbackRef,
      isFallback: false,
    })
    return response.data
  } catch (error: unknown) {
    if (import.meta.client && !isUnauthorizedHttpError(error)) {
      const snapshot = await useOfflineStorage().loadSessionSnapshot()
      if (snapshot) {
        setSessionUser(user, hasLoadedSession, snapshot.user, {
          offlineFallbackRef,
          isFallback: true,
        })
        return snapshot.user
      }
    }
    setSessionUser(user, hasLoadedSession, null, { offlineFallbackRef, isFallback: false })
    return null
  }
}

/**
 * Gerencia sessão autenticada do motorista, fluxos de login/logout e recuperação de senha.
 */
export function useAuthSession(): AuthSessionState {
  const { user, hasLoadedSession, sessionOfflineFallback } = createAuthStateRefs()

  return {
    user,
    hasLoadedSession,
    sessionOfflineFallback,
    isAuthenticated: computed(() => user.value !== null),
    fetchSession: (force = false) =>
      performFetchSession(user, hasLoadedSession, sessionOfflineFallback, force),
    login: (payload) => performLogin(user, hasLoadedSession, sessionOfflineFallback, payload),
    logout: () => performLogout(user, hasLoadedSession, sessionOfflineFallback),
    requestPasswordReset,
    confirmPasswordReset,
    setSessionUser: (nextUser) =>
      setSessionUser(user, hasLoadedSession, nextUser, {
        offlineFallbackRef: sessionOfflineFallback,
        isFallback: false,
      }),
    clearSessionState: () =>
      setSessionUser(user, hasLoadedSession, null, {
        offlineFallbackRef: sessionOfflineFallback,
        isFallback: false,
      }),
  }
}

import type { NuxtError } from '#app'
import {
  computed,
  getCurrentInstance,
  onMounted,
  onServerPrefetch,
  ref,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue'
import type { SessionUser } from '#shared/schemas/auth.schema'
import type {
  DriverSettingsResponse,
  UpdateCredentialsInput,
  UpdateDriverProfileInput,
  UpdateTelemetryTargetsInput,
} from '#shared/schemas/settings.schema'
import type { ApiItemResponse } from '#shared/types/domain'
import { computeInitials, formatDriverSummary } from '#shared/utils/driver-profile'
import { useApiFetch } from './useApiFetch'
import { useAuthSession } from './useAuthSession'
import { invalidateDashboardCache } from './useDashboard'
import { useOfflineStorage } from './useOfflineStorage'

const DRIVER_SETTINGS_CACHE_KEY = 'driver-settings'

export interface DriverSettingsState {
  settings: ComputedRef<DriverSettingsResponse | null>
  pending: ComputedRef<boolean>
  error: Ref<NuxtError<unknown> | undefined>
  refresh: () => Promise<void>
  saveProfile: (payload: UpdateDriverProfileInput) => Promise<DriverSettingsResponse>
  saveCredentials: (payload: UpdateCredentialsInput) => Promise<DriverSettingsResponse>
  saveTargets: (payload: UpdateTelemetryTargetsInput) => Promise<DriverSettingsResponse>
}

function toSessionUser(settings: DriverSettingsResponse): SessionUser {
  return {
    id: settings.id,
    name: settings.name,
    email: settings.email,
    initials: computeInitials(settings.name),
    vehicleSummary: formatDriverSummary(settings.vehicleModel),
  }
}

function attachSettingsLifecycle(
  settingsAsyncData: ReturnType<typeof useApiFetch<ApiItemResponse<DriverSettingsResponse>>>,
  cachedFallback: Ref<DriverSettingsResponse | null>,
): void {
  const auth = useAuthSession()
  const storage = useOfflineStorage()

  if (import.meta.client) {
    watch(
      () => settingsAsyncData.data.value?.data,
      (payload) => {
        const driverId = auth.user.value?.id
        if (payload && driverId) {
          void storage.setReadCache(driverId, 'settings', 'current', payload)
        }
      },
      { immediate: true },
    )
  }
  if (!getCurrentInstance()) {
    return
  }
  onServerPrefetch(async () => {
    await settingsAsyncData
  })
  onMounted(async () => {
    const driverId = auth.user.value?.id
    if (!driverId) {
      return
    }
    const cached = await storage.getReadCache<DriverSettingsResponse>(
      driverId,
      'settings',
      'current',
    )
    if (cached) {
      cachedFallback.value = cached.payload
    }
  })
}

/**
 * Gerencia leitura SSR, cache offline e mutações de cadastro, credenciais e metas do motorista.
 */
export function useDriverSettings(): DriverSettingsState {
  const { user, setSessionUser } = useAuthSession()
  const storage = useOfflineStorage()
  const cachedFallback = ref<DriverSettingsResponse | null>(null)
  const settingsAsyncData = useApiFetch<ApiItemResponse<DriverSettingsResponse>>('/settings', {
    key: DRIVER_SETTINGS_CACHE_KEY,
  })

  attachSettingsLifecycle(settingsAsyncData, cachedFallback)

  const settings = computed(
    () => settingsAsyncData.data.value?.data ?? cachedFallback.value ?? null,
  )
  const pending = computed(
    () => settingsAsyncData.status.value === 'pending' && !cachedFallback.value,
  )

  async function persistSettings<TPayload extends Record<string, unknown>>(
    endpoint: string,
    payload: TPayload,
    syncSession: boolean,
  ): Promise<DriverSettingsResponse> {
    const response = await $fetch<ApiItemResponse<DriverSettingsResponse>>(endpoint, {
      method: 'PUT',
      body: payload,
    })

    settingsAsyncData.data.value = response
    cachedFallback.value = response.data
    if (import.meta.client && user.value?.id) {
      void storage.setReadCache(user.value.id, 'settings', 'current', response.data)
    }
    if (syncSession) {
      setSessionUser(toSessionUser(response.data))
    }
    await invalidateDashboardCache(true)
    return response.data
  }

  return {
    settings,
    pending,
    error: computed(() =>
      cachedFallback.value ? undefined : settingsAsyncData.error.value,
    ) as Ref<NuxtError<unknown> | undefined>,
    refresh: () => settingsAsyncData.refresh(),
    saveProfile: (payload) => persistSettings('/api/settings/profile', payload, true),
    saveCredentials: (payload) => persistSettings('/api/settings/credentials', payload, true),
    saveTargets: (payload) => persistSettings('/api/settings/targets', payload, false),
  }
}

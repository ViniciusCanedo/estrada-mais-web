import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { SessionUser } from '#shared/schemas/auth.schema'
import type { OutboxItem } from '#shared/schemas/sync.schema'

const OFFLINE_DB_NAME = 'estrada-mais-offline'
const OFFLINE_DB_VERSION = 1
const MAX_READ_CACHE_MONTHS = 12

export type OfflineCacheResource = 'trips' | 'expenses' | 'dashboard' | 'settings'

export interface SessionSnapshotRecord {
  key: 'active'
  user: SessionUser
  savedAt: string
  lastVerifiedAt: string
}

export interface ReadCacheRecord<TPayload = unknown> {
  cacheKey: string
  driverId: number
  resource: OfflineCacheResource
  scopeKey: string
  payload: TPayload
  cachedAt: string
  updatedAt: string
}

export interface StorageEstimateInfo {
  usedBytes: number | null
  quotaBytes: number | null
}

export interface OfflineStorageClient {
  saveSessionSnapshot: (user: SessionUser) => Promise<void>
  loadSessionSnapshot: () => Promise<SessionSnapshotRecord | null>
  clearSessionSnapshot: () => Promise<void>
  getReadCache: <TPayload>(
    driverId: number,
    resource: OfflineCacheResource,
    scopeKey: string,
  ) => Promise<ReadCacheRecord<TPayload> | null>
  setReadCache: <TPayload>(
    driverId: number,
    resource: OfflineCacheResource,
    scopeKey: string,
    payload: TPayload,
  ) => Promise<void>
  listReadCacheByDriver: (driverId: number) => Promise<ReadCacheRecord[]>
  listOutboxByDriver: (driverId: number) => Promise<OutboxItem[]>
  putOutboxItem: (item: OutboxItem) => Promise<void>
  deleteOutboxItem: (id: string) => Promise<void>
  estimateStorage: () => Promise<StorageEstimateInfo>
}

interface EstradaOfflineDB extends DBSchema {
  sessionSnapshot: {
    key: 'active'
    value: SessionSnapshotRecord
  }
  readCache: {
    key: string
    value: ReadCacheRecord
    indexes: {
      byDriver: number
      byUpdatedAt: string
    }
  }
  outbox: {
    key: string
    value: OutboxItem
    indexes: {
      byDriverStatus: [number, string]
      byDriverCreated: [number, string]
      byEntity: [number, string, number]
    }
  }
}

let dbPromise: Promise<IDBPDatabase<EstradaOfflineDB>> | null = null

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined'
}

async function getOfflineDb(): Promise<IDBPDatabase<EstradaOfflineDB> | null> {
  if (!hasIndexedDb()) {
    return null
  }
  if (!dbPromise) {
    dbPromise = openDB<EstradaOfflineDB>(OFFLINE_DB_NAME, OFFLINE_DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('sessionSnapshot')) {
          db.createObjectStore('sessionSnapshot', { keyPath: 'key' })
        }
        if (!db.objectStoreNames.contains('readCache')) {
          const cacheStore = db.createObjectStore('readCache', { keyPath: 'cacheKey' })
          cacheStore.createIndex('byDriver', 'driverId')
          cacheStore.createIndex('byUpdatedAt', 'updatedAt')
        }
        if (!db.objectStoreNames.contains('outbox')) {
          const outboxStore = db.createObjectStore('outbox', { keyPath: 'id' })
          outboxStore.createIndex('byDriverStatus', ['driverId', 'status'])
          outboxStore.createIndex('byDriverCreated', ['driverId', 'createdAt'])
          outboxStore.createIndex('byEntity', ['driverId', 'entityType', 'serverId'])
        }
      },
    }).catch(() => {
      dbPromise = null
      return null as unknown as IDBPDatabase<EstradaOfflineDB>
    })
  }
  return dbPromise
}

function buildReadCacheKey(
  driverId: number,
  resource: OfflineCacheResource,
  scopeKey: string,
): string {
  return `driver:${driverId}:${resource}:${scopeKey}`
}

async function pruneOldReadCache(
  db: IDBPDatabase<EstradaOfflineDB>,
  driverId: number,
): Promise<void> {
  const entries = await db.getAllFromIndex('readCache', 'byDriver', driverId)
  const monthlyEntries = entries.filter((item) => item.resource !== 'settings')
  const distinctScopes = [...new Set(monthlyEntries.map((item) => item.scopeKey))]
  if (distinctScopes.length <= MAX_READ_CACHE_MONTHS) {
    return
  }
  const oldest = [...monthlyEntries].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
  const victim = oldest[0]
  if (victim) {
    await db.delete('readCache', victim.cacheKey)
  }
}

async function saveSessionSnapshot(user: SessionUser): Promise<void> {
  const db = await getOfflineDb()
  if (!db) {
    return
  }
  const nowIso = new Date().toISOString()
  await db.put('sessionSnapshot', {
    key: 'active',
    user,
    savedAt: nowIso,
    lastVerifiedAt: nowIso,
  })
}

async function loadSessionSnapshot(): Promise<SessionSnapshotRecord | null> {
  const db = await getOfflineDb()
  if (!db) {
    return null
  }
  return (await db.get('sessionSnapshot', 'active')) ?? null
}

async function clearSessionSnapshot(): Promise<void> {
  const db = await getOfflineDb()
  if (!db) {
    return
  }
  await db.delete('sessionSnapshot', 'active')
}

async function getReadCache<TPayload>(
  driverId: number,
  resource: OfflineCacheResource,
  scopeKey: string,
): Promise<ReadCacheRecord<TPayload> | null> {
  const db = await getOfflineDb()
  if (!db) {
    return null
  }
  const entry = await db.get('readCache', buildReadCacheKey(driverId, resource, scopeKey))
  return (entry as ReadCacheRecord<TPayload> | undefined) ?? null
}

async function setReadCache<TPayload>(
  driverId: number,
  resource: OfflineCacheResource,
  scopeKey: string,
  payload: TPayload,
): Promise<void> {
  const db = await getOfflineDb()
  if (!db) {
    return
  }
  const nowIso = new Date().toISOString()
  const record: ReadCacheRecord<TPayload> = {
    cacheKey: buildReadCacheKey(driverId, resource, scopeKey),
    driverId,
    resource,
    scopeKey,
    payload,
    cachedAt: nowIso,
    updatedAt: nowIso,
  }
  try {
    await db.put('readCache', record)
    await pruneOldReadCache(db, driverId)
  } catch {
    await pruneOldReadCache(db, driverId)
  }
}

async function listReadCacheByDriver(driverId: number): Promise<ReadCacheRecord[]> {
  const db = await getOfflineDb()
  return db ? db.getAllFromIndex('readCache', 'byDriver', driverId) : []
}

async function listOutboxByDriver(driverId: number): Promise<OutboxItem[]> {
  const db = await getOfflineDb()
  if (!db) {
    return []
  }
  return db.getAllFromIndex(
    'outbox',
    'byDriverCreated',
    IDBKeyRange.bound([driverId, ''], [driverId, '\uffff']),
  )
}

async function putOutboxItem(item: OutboxItem): Promise<void> {
  const db = await getOfflineDb()
  if (db) {
    await db.put('outbox', item)
  }
}

async function deleteOutboxItem(id: string): Promise<void> {
  const db = await getOfflineDb()
  if (db) {
    await db.delete('outbox', id)
  }
}

async function estimateStorage(): Promise<StorageEstimateInfo> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return { usedBytes: null, quotaBytes: null }
  }
  try {
    const estimate = await navigator.storage.estimate()
    return {
      usedBytes: typeof estimate.usage === 'number' ? estimate.usage : null,
      quotaBytes: typeof estimate.quota === 'number' ? estimate.quota : null,
    }
  } catch {
    return { usedBytes: null, quotaBytes: null }
  }
}

/**
 * Reseta o handle em memória do IndexedDB exclusivamente para testes automatizados.
 */
export function resetOfflineDbHandleForTests(): void {
  dbPromise = null
}

/**
 * Encapsula o armazenamento IndexedDB (`idb`) isolado por motorista para sessão, cache e outbox.
 */
export function useOfflineStorage(): OfflineStorageClient {
  return {
    saveSessionSnapshot,
    loadSessionSnapshot,
    clearSessionSnapshot,
    getReadCache,
    setReadCache,
    listReadCacheByDriver,
    listOutboxByDriver,
    putOutboxItem,
    deleteOutboxItem,
    estimateStorage,
  }
}

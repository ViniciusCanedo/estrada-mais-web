import { z } from 'zod'

export const OUTBOX_STATUSES = [
  'pendente',
  'sincronizando',
  'sincronizado',
  'erro',
  'conflito',
] as const

export const OUTBOX_ENTITY_TYPES = ['trip', 'expense'] as const
export const OUTBOX_OPERATIONS = ['create', 'update', 'delete'] as const

export const outboxStatusSchema = z.enum(OUTBOX_STATUSES)
export const outboxEntityTypeSchema = z.enum(OUTBOX_ENTITY_TYPES)
export const outboxOperationSchema = z.enum(OUTBOX_OPERATIONS)

export const clientIdSchema = z.uuid('Identificador de sincronização inválido.')
export const expectedUpdatedAtSchema = z.iso.datetime('Timestamp de versão inválido.')

export const expectedUpdatedAtQuerySchema = z.object({
  expectedUpdatedAt: expectedUpdatedAtSchema.optional(),
})

export const outboxItemSchema = z.object({
  id: clientIdSchema,
  driverId: z.number().int().positive(),
  entityType: outboxEntityTypeSchema,
  operation: outboxOperationSchema,
  localTempId: z.number().int().negative().optional(),
  serverId: z.number().int().positive().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  expectedUpdatedAt: expectedUpdatedAtSchema.nullable().optional(),
  previousSnapshot: z.record(z.string(), z.unknown()).nullable().optional(),
  status: outboxStatusSchema,
  retryCount: z.number().int().nonnegative(),
  nextRetryAt: z.string().nullable(),
  lastError: z.string().nullable(),
  conflictSnapshot: z.record(z.string(), z.unknown()).nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type OutboxStatus = z.infer<typeof outboxStatusSchema>
export type OutboxEntityType = z.infer<typeof outboxEntityTypeSchema>
export type OutboxOperation = z.infer<typeof outboxOperationSchema>
export type ExpectedUpdatedAtQuery = z.infer<typeof expectedUpdatedAtQuerySchema>
export type OutboxItem = z.infer<typeof outboxItemSchema>

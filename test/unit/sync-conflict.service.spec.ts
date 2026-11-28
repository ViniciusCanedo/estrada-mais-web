import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  createDatabaseClient,
  resetDatabaseSingletonForTests,
  type AppDatabase,
} from '../../server/database/client'
import { runMigrations } from '../../server/database/migrate'
import { createTestDriver } from '../../server/database/seed'
import { ExpenseRepository } from '../../server/repositories/expense.repository'
import { TripRepository } from '../../server/repositories/trip.repository'
import { ExpenseService } from '../../server/services/expense.service'
import { TripService } from '../../server/services/trip.service'
import { DomainError } from '../../server/utils/domain-error'

describe('Idempotência e conflito de versão (TripService & ExpenseService)', () => {
  let db: AppDatabase
  let tripService: TripService
  let expenseService: ExpenseService
  let driverId: number

  beforeEach(async () => {
    db = createDatabaseClient(':memory:')
    runMigrations(db)
    let tick = 0
    tripService = new TripService({
      tripRepo: new TripRepository(db),
      nowProvider: () => new Date(Date.UTC(2026, 8, 17, 12, 0, tick++)),
    })
    expenseService = new ExpenseService({ expenseRepo: new ExpenseRepository(db) })
    driverId = (await createTestDriver(db)).id
  })

  afterEach(() => {
    resetDatabaseSingletonForTests()
    if (db.$client.open) {
      db.$client.close()
    }
  })

  it('garante idempotência via clientId ao criar viagem e despesa', () => {
    const clientTripId = '11111111-1111-4111-8111-111111111111'
    const firstTrip = tripService.createTrip(driverId, {
      clientId: clientTripId,
      tripDate: '2026-09-17',
      origin: 'Santos, SP',
      destination: 'Campinas, SP',
      freightValueReais: 1500,
      tollCostReais: 100,
      kmStart: 1000,
      kmEnd: 1200,
      fuelLiters: 50,
      fuelCostReais: 300,
    })
    const duplicateTrip = tripService.createTrip(driverId, {
      clientId: clientTripId,
      tripDate: '2026-09-17',
      origin: 'Santos, SP',
      destination: 'Campinas, SP',
      freightValueReais: 1500,
      tollCostReais: 100,
      kmStart: 1000,
      kmEnd: 1200,
      fuelLiters: 50,
      fuelCostReais: 300,
    })
    expect(duplicateTrip.id).toBe(firstTrip.id)

    const clientExpenseId = '22222222-2222-4222-8222-222222222222'
    const firstExpense = expenseService.createExpense(driverId, {
      clientId: clientExpenseId,
      category: 'pedagio',
      expenseDate: '2026-09-17',
      description: 'Pedágio Anhanguera',
      amountReais: 45,
      paymentMethod: 'pix',
    })
    const duplicateExpense = expenseService.createExpense(driverId, {
      clientId: clientExpenseId,
      category: 'pedagio',
      expenseDate: '2026-09-17',
      description: 'Pedágio Anhanguera',
      amountReais: 45,
      paymentMethod: 'pix',
    })
    expect(duplicateExpense.id).toBe(firstExpense.id)
  })

  it('retorna CONFLICT com serverSnapshot quando expectedUpdatedAt diverge em viagem', () => {
    const created = tripService.createTrip(driverId, {
      tripDate: '2026-09-17',
      origin: 'Santos, SP',
      destination: 'Campinas, SP',
      freightValueReais: 1500,
      tollCostReais: 100,
      kmStart: 1000,
      kmEnd: 1200,
      fuelLiters: 50,
      fuelCostReais: 300,
    })
    const updated = tripService.updateTrip(driverId, created.id, {
      tripDate: '2026-09-17',
      origin: 'Santos, SP',
      destination: 'Jundiaí, SP',
      freightValueReais: 1600,
      tollCostReais: 100,
      kmStart: 1000,
      kmEnd: 1200,
      fuelLiters: 50,
      fuelCostReais: 300,
      expectedUpdatedAt: created.updatedAt,
    })
    expect(updated.destination).toBe('Jundiaí, SP')

    try {
      tripService.updateTrip(driverId, created.id, {
        tripDate: '2026-09-17',
        origin: 'Santos, SP',
        destination: 'Sorocaba, SP',
        freightValueReais: 1700,
        tollCostReais: 100,
        kmStart: 1000,
        kmEnd: 1200,
        fuelLiters: 50,
        fuelCostReais: 300,
        expectedUpdatedAt: created.updatedAt,
      })
      expect.unreachable('Esperava CONFLICT')
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainError)
      const domainError = error as DomainError
      expect(domainError.code).toBe('CONFLICT')
      expect(domainError.details?.entityType).toBe('trip')
      expect(domainError.details?.serverUpdatedAt).toBe(updated.updatedAt)
    }

    expect(() => tripService.deleteTrip(driverId, created.id, created.updatedAt)).toThrowError(
      DomainError,
    )
    expect(() => tripService.deleteTrip(driverId, created.id, updated.updatedAt)).not.toThrow()
  })

  it('retorna CONFLICT com serverSnapshot quando expectedUpdatedAt diverge em despesa', () => {
    const created = expenseService.createExpense(driverId, {
      category: 'alimentacao',
      expenseDate: '2026-09-17',
      description: 'Almoço na estrada',
      amountReais: 38,
      paymentMethod: 'pix',
    })
    const staleTimestamp = '2020-01-01T00:00:00.000Z'

    try {
      expenseService.updateExpense(driverId, created.id, {
        category: 'alimentacao',
        expenseDate: '2026-09-17',
        description: 'Atualização obsoleta',
        amountReais: 42,
        paymentMethod: 'pix',
        expectedUpdatedAt: staleTimestamp,
      })
      expect.unreachable('Esperava CONFLICT')
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainError)
      const domainError = error as DomainError
      expect(domainError.code).toBe('CONFLICT')
      expect(domainError.details?.entityType).toBe('expense')
      expect(domainError.details?.serverUpdatedAt).toBe(created.updatedAt)
    }

    expect(() => expenseService.deleteExpense(driverId, created.id, staleTimestamp)).toThrowError(
      DomainError,
    )
    expect(() =>
      expenseService.deleteExpense(driverId, created.id, created.updatedAt),
    ).not.toThrow()
  })
})

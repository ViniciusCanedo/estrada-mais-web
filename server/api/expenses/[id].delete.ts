import { defineEventHandler, getValidatedQuery, getValidatedRouterParams } from 'h3'
import { expenseIdParamsSchema } from '#shared/schemas/expense.schema'
import { expectedUpdatedAtQuerySchema } from '#shared/schemas/sync.schema'
import type { ApiSuccessResponse } from '#shared/types/domain'
import { expenseService } from '../../services/expense.service'
import { withAuthenticatedDriver } from '../../utils/session'

export default defineEventHandler((event): Promise<ApiSuccessResponse> =>
  withAuthenticatedDriver(event, async (driverId) => {
    const params = await getValidatedRouterParams(event, expenseIdParamsSchema.parse)
    const query = await getValidatedQuery(event, expectedUpdatedAtQuerySchema.parse)
    expenseService.deleteExpense(driverId, params.id, query.expectedUpdatedAt)
    return { success: true }
  }),
)

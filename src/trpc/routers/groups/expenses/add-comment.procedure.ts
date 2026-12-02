import {
  addExpenseComment,
  expenseCommentBodySchema,
} from '@/lib/expense-comments'
import { baseProcedure } from '@/trpc/init'
import { TRPCError } from '@trpc/server'
import { z } from 'zod'

export const addGroupExpenseCommentProcedure = baseProcedure
  .input(
    z.object({
      groupId: z.string().min(1),
      expenseId: z.string().min(1),
      authorId: z.string().min(1),
      body: expenseCommentBodySchema,
    }),
  )
  .mutation(async ({ input }) => {
    const result = await addExpenseComment(input)
    if ('error' in result) {
      throw new TRPCError({
        code: result.error === 'expense-not-found' ? 'NOT_FOUND' : 'FORBIDDEN',
        message:
          result.error === 'expense-not-found'
            ? 'Expense not found'
            : 'Author must belong to the expense group',
      })
    }

    return { comment: result.comment }
  })

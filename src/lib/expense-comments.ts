import { z } from 'zod'
import { prisma } from './prisma'
import { randomId } from './random'

export const expenseCommentBodySchema = z.string().trim().min(1).max(500)

export async function listExpenseComments(groupId: string, expenseId: string) {
  const expense = await prisma.expense.findFirst({
    where: { id: expenseId, groupId },
    select: { id: true },
  })
  if (!expense) return null

  return prisma.expenseComment.findMany({
    where: { expenseId },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
}

export async function addExpenseComment({
  groupId,
  expenseId,
  authorId,
  body,
}: {
  groupId: string
  expenseId: string
  authorId: string
  body: string
}) {
  const trimmedBody = expenseCommentBodySchema.parse(body)
  const [expense, author] = await Promise.all([
    prisma.expense.findFirst({
      where: { id: expenseId, groupId },
      select: { id: true },
    }),
    prisma.participant.findFirst({
      where: { id: authorId, groupId },
      select: { id: true, name: true },
    }),
  ])

  if (!expense) return { error: 'expense-not-found' as const }
  if (!author) return { error: 'author-not-found' as const }

  const comment = await prisma.expenseComment.create({
    data: {
      id: randomId(),
      expenseId,
      authorId,
      authorName: author.name,
      body: trimmedBody,
    },
  })

  return { comment }
}

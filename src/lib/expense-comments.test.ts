import {
  addExpenseComment,
  expenseCommentBodySchema,
  listExpenseComments,
} from './expense-comments'
import { prisma } from './prisma'

jest.mock('./prisma', () => ({
  prisma: {
    expense: { findFirst: jest.fn() },
    participant: { findFirst: jest.fn() },
    expenseComment: { create: jest.fn(), findMany: jest.fn() },
  },
}))

jest.mock('./random', () => ({
  randomId: () => 'comment-1',
}))

describe('expense comments', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest
      .mocked(prisma.expense.findFirst)
      .mockResolvedValue({ id: 'expense-1' } as never)
    jest.mocked(prisma.participant.findFirst).mockResolvedValue({
      id: 'participant-1',
      name: 'John',
    } as never)
  })

  it('trims and saves a comment with the author name', async () => {
    const createdAt = new Date('2026-12-02T12:00:00.000Z')
    jest.mocked(prisma.expenseComment.create).mockResolvedValue({
      id: 'comment-1',
      expenseId: 'expense-1',
      authorId: 'participant-1',
      authorName: 'John',
      body: 'I used a coupon.',
      createdAt,
    })

    const result = await addExpenseComment({
      groupId: 'group-1',
      expenseId: 'expense-1',
      authorId: 'participant-1',
      body: '  I used a coupon.  ',
    })

    expect(prisma.expenseComment.create).toHaveBeenCalledWith({
      data: {
        id: expect.any(String),
        expenseId: 'expense-1',
        authorId: 'participant-1',
        authorName: 'John',
        body: 'I used a coupon.',
      },
    })
    expect(result).toHaveProperty('comment.body', 'I used a coupon.')
  })

  it('rejects comments outside the trimmed 1–500 character range', async () => {
    expect(() => expenseCommentBodySchema.parse('   ')).toThrow()
    expect(() =>
      expenseCommentBodySchema.parse(` ${'x'.repeat(501)} `),
    ).toThrow()

    await expect(
      addExpenseComment({
        groupId: 'group-1',
        expenseId: 'expense-1',
        authorId: 'participant-1',
        body: 'x'.repeat(501),
      }),
    ).rejects.toThrow()
    expect(prisma.expenseComment.create).not.toHaveBeenCalled()
  })

  it('rejects an author who does not belong to the supplied group', async () => {
    jest.mocked(prisma.participant.findFirst).mockResolvedValue(null as never)

    const result = await addExpenseComment({
      groupId: 'group-1',
      expenseId: 'expense-1',
      authorId: 'participant-from-another-group',
      body: 'A note',
    })

    expect(prisma.participant.findFirst).toHaveBeenCalledWith({
      where: { id: 'participant-from-another-group', groupId: 'group-1' },
      select: { id: true, name: true },
    })
    expect(result).toEqual({ error: 'author-not-found' })
    expect(prisma.expenseComment.create).not.toHaveBeenCalled()
  })

  it('rejects an expense that does not belong to the supplied group', async () => {
    jest.mocked(prisma.expense.findFirst).mockResolvedValue(null as never)

    const result = await addExpenseComment({
      groupId: 'group-1',
      expenseId: 'expense-from-another-group',
      authorId: 'participant-1',
      body: 'A note',
    })

    expect(result).toEqual({ error: 'expense-not-found' })
    expect(prisma.expenseComment.create).not.toHaveBeenCalled()
  })

  it('lists comments by creation time and then id', async () => {
    const comments = [
      {
        id: 'comment-1',
        expenseId: 'expense-1',
        authorId: 'participant-1',
        authorName: 'John',
        body: 'First',
        createdAt: new Date('2026-12-02T12:00:00.000Z'),
      },
    ]
    jest
      .mocked(prisma.expenseComment.findMany)
      .mockResolvedValue(comments as never)

    const result = await listExpenseComments('group-1', 'expense-1')

    expect(prisma.expenseComment.findMany).toHaveBeenCalledWith({
      where: { expenseId: 'expense-1' },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    })
    expect(result).toEqual(comments)
  })
})

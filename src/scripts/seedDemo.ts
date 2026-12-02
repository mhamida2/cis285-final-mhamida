import { prisma } from '@/lib/prisma'

const groupId = 'final-demo'

const participants = [
  { id: 'final-demo-john', name: 'John' },
  { id: 'final-demo-jane', name: 'Jane' },
  { id: 'final-demo-jack', name: 'Jack' },
]

const expenses = [
  {
    id: 'final-demo-pizza',
    title: 'Pizza',
    amount: 4500,
    expenseDate: new Date('2026-12-01T00:00:00.000Z'),
    paidById: 'final-demo-john',
    paidFor: participants.map(({ id }) => ({ participantId: id, shares: 100 })),
  },
  {
    id: 'final-demo-groceries',
    title: 'Groceries',
    amount: 3250,
    expenseDate: new Date('2026-12-02T00:00:00.000Z'),
    paidById: 'final-demo-jane',
    paidFor: participants.map(({ id }) => ({ participantId: id, shares: 100 })),
  },
  {
    id: 'final-demo-train',
    title: 'Train tickets',
    amount: 2100,
    expenseDate: new Date('2026-12-03T00:00:00.000Z'),
    paidById: 'final-demo-jack',
    paidFor: participants.map(({ id }) => ({ participantId: id, shares: 100 })),
  },
]

async function seedDemo() {
  try {
    await prisma.group.upsert({
      where: { id: groupId },
      create: {
        id: groupId,
        name: 'Final Demo',
        currency: '$',
        currencyCode: 'USD',
      },
      update: {
        name: 'Final Demo',
        currency: '$',
        currencyCode: 'USD',
      },
    })

    for (const participant of participants) {
      await prisma.participant.upsert({
        where: { id: participant.id },
        create: { ...participant, groupId },
        update: { ...participant, groupId },
      })
    }

    for (const expense of expenses) {
      const { paidFor, ...expenseData } = expense
      await prisma.expense.upsert({
        where: { id: expense.id },
        create: {
          ...expenseData,
          groupId,
          categoryId: 0,
          splitMode: 'EVENLY',
          paidFor: { createMany: { data: paidFor } },
        },
        update: {
          title: expense.title,
          amount: expense.amount,
          expenseDate: expense.expenseDate,
          paidById: expense.paidById,
        },
      })
    }

    await prisma.expenseComment.upsert({
      where: { id: 'final-demo-pizza-comment' },
      create: {
        id: 'final-demo-pizza-comment',
        expenseId: 'final-demo-pizza',
        authorId: 'final-demo-john',
        authorName: 'John',
        body: 'I used a coupon.',
      },
      update: {
        authorId: 'final-demo-john',
        authorName: 'John',
        body: 'I used a coupon.',
      },
    })

    console.log('Demo data is ready: /groups/final-demo')
  } finally {
    await prisma.$disconnect()
  }
}

seedDemo().catch((error: unknown) => {
  console.error('Failed to seed demo data:', error)
  process.exitCode = 1
})

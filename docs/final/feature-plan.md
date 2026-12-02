# Feature plan: Expense Comments

## 1. Existing system

### Architecture

The browser displays Spliit’s Next.js pages and React components. The
expense form uses the tRPC client to send requests to the server. The
server routes each request to a procedure, validates the input, and calls
the shared application logic in `src/lib/`. Prisma Client reads and
writes data in PostgreSQL.

[Architecture component diagram](../../design/final/architecture.puml)

### Data model

A group can have many participants and expenses. Each expense records
one payer through `paidById`. The people sharing the cost are represented
by `ExpensePaidFor` records, each of which links one expense to one
participant and stores their share. For the $30 Pizza example, John is
the payer, and John, Jane, and Jack each have a record in the split.

[Data model class diagram](../../design/final/data-model.puml)

### Request trace — Add an expense

1. When I click Create, `src/app/groups/[groupId]/expenses/create-expense-form.tsx`
   calls the `groups.expenses.create` tRPC mutation with the group ID and
   the submitted form values.
2. `src/app/api/trpc/[trpc]/route.ts` receives the request. The create
   procedure in `src/trpc/routers/groups/expenses/create.procedure.ts`
   validates the input using `expenseFormSchema` from `src/lib/schemas.ts`
   for the expense fields.
3. The procedure calls `createExpense()` in `src/lib/api.ts`. Prisma
   writes the expense and its paid-for records to PostgreSQL. The
   procedure returns the new expense ID.

## 2. Existing code I will change

- `src/app/groups/[groupId]/expenses/edit-expense-form.tsx` loads the
  expense and group, and will display the comments panel on the edit page.
- `src/trpc/routers/groups/expenses/index.ts` registers expense operations,
  and will register the procedures for listing and adding comments.
- `prisma/schema.prisma` defines the database models, and will define how
  a comment links to an expense and its author.
- `messages/en-US.json` contains English interface text, and will provide
  the comments panel labels and feedback messages.

## 3. Requirements

- **FR-01 — Add a comment.** Given John belongs to Practice Trip and has
  the Pizza expense open for editing, when he posts “I used a coupon,”
  then the comment appears with his name and the time it was posted.
- **FR-02 — View saved comments.** Given Pizza has comments, when a
  participant opens or reloads the edit page, then the saved comments
  appear oldest first.
- **FR-03 — Validate comment length.** Given a comment is blank after
  trimming or exceeds 500 characters after trimming, when it is
  submitted, then the server rejects it and saves no comment.
- **FR-04 — Validate the author’s group.** Given the selected author
  belongs to a different group, when a comment is submitted, then the
  server rejects it and saves no comment.
- **NFR-01 — Preserve existing expense editing.** The existing expense
  tests will still pass after comments are added.
- **Out of scope.** Comment editing, deletion, replies, and notifications.

## 4. Design

### Database

Add an `ExpenseComment` model with `id`, `expenseId`, `authorId`,
`authorName`, `body`, and `createdAt`. Each comment belongs to one
expense. Deleting the expense deletes its comments. Store the author's
display name at posting time so old comments still show who wrote them
if that participant is renamed or removed. Make `authorId` optional in
the database and set it to null on participant removal.

Use a new Prisma migration named `add_expense_comments`.

### API

- `groups.expenses.listComments` takes `groupId` and `expenseId`. It
  checks that the expense belongs to the group and returns comments
  ordered by `createdAt`, then by `id` to break ties.
- `groups.expenses.addComment` takes `groupId`, `expenseId`, `authorId`,
  and `body`. The server checks that the expense and selected participant
  belong to the supplied group. It trims the comment and rejects text
  outside 1–500 characters. It looks up the author's name and saves the
  comment with a server-generated timestamp.

### UI sketch

| Area on the expense edit page | What it shows |
| --- | --- |
| Comments | Saved comments with author, date and time, and text |
| Author | Participant dropdown populated from the group |
| Comment | Text box and a Post comment button |
| Feedback | An error beside the comment form if posting fails |

The comments panel has its own submit action so posting a comment
does not submit any pending edits to the expense.

[Expense comment sequence diagram](../../design/final/sequence.puml)

## 5. Test results

| Requirement | Automated result | Manual check |
| --- | --- | --- |
| FR-01 — Add a comment | Jest comment creation test passed. | Passed. Posted “Used coupon” as John and confirmed the author and timestamp appeared. |
| FR-02 — View saved comments oldest first | Jest confirmed ordering by creation time and ID. | Passed for persistence. The posted comment was still visible after refreshing. |
| FR-03 — Validate comment length | Jest confirmed rejection of blank and over-500-character comments. | Passed for empty input. The browser blocked submission and displayed “Please fill out this field.” |
| FR-04 — Validate the author’s group | Jest confirmed rejection of an author from another group and checked that the expense belongs to the group. | Covered by the automated tests. |
| NFR-01 — Preserve existing expense editing | Full Jest run passed all 520 tests across 44 suites. | Opened the expense edit page and tested comments. |
| Demo seed — `seed:demo` | `npm run seed:demo` completed twice after updating the script to load `.env`. | Opened `/groups/final-demo` and tested the comments panel. |
| Type check | `npm run check-types` completed without errors. | N/A |
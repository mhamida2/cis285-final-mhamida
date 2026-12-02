# AI Log

- **Architecture diagram (Copilot).** I asked Copilot to inspect
  Spliit and diagram the add-expense request from the browser to
  PostgreSQL. I checked the request against the source and corrected
  the label for `expenseFormSchema`.
- **Data model (Copilot).** I asked Copilot to turn `prisma/schema.prisma`
  into a class diagram. I reviewed the schema and corrected the
  multiplicities for categories and expense documents.
  - **Expense Comments implementation (Copilot).** I asked Copilot to
  read `docs/final/feature-plan.md` and implement Expense Comments,
  including server validation, a Prisma migration, Jest tests, and a
  repeatable demo seed. Copilot generated the comments panel, tRPC
  procedures, migration, tests, and seed script.
- **Review and verification.** I restored the architecture and data
  model diagrams to their planning versions because they describe the
  original Spliit system. I fixed the seed command to load `.env` and
  ran it successfully twice. I verified that a posted comment showed
  its author and timestamp, stayed visible after refreshing, and that
  the browser rejected an empty submission. The full Jest suite passed
  520 tests, and the TypeScript check passed.
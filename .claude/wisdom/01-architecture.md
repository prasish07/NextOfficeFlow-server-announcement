# Architecture Issues — NextOfficeFlow Announcement Service

---

## ARC-001: Service calls back to main server — breaks microservice isolation
**Status:** [PENDING]
**File:** `src/controllers/announcement.ts`
**Severity:** 🔴 Critical (architectural)

### What Was Bad
The announcement service makes 3 separate HTTP calls to the main server on every announcement creation:
```typescript
// ❌ Three HTTP calls back to the main server in createAnnouncement:

// 1. Create calendar event
const response = await axios.post(`${config.baseUrl}/api/v1/event`, { ... });

// 2. Send notification to all users
const notification = await axios.post(`${config.baseUrl}/api/v1/notification`, { ... });

// 3. Get employee list for email
const employees = await axios.get(`${config.baseUrl}/api/v1/employee`, { ... });
```
Also in `getAllAnnouncements` and `getAnnouncement`, an HTTP call fetches employee info per announcement.

**Problems:**
- If the main server is down, announcement creation fails
- Creates a circular dependency: Gateway → Announcement Service → Main Server → back
- Defeats the purpose of separating the services
- No retry logic — one failed HTTP call fails the whole request

### How To Fix (production approach)
Use an event/message queue (Redis pub/sub, RabbitMQ, or BullMQ):
```
Announcement Service publishes: { event: "announcement.created", data: { ... } }
Main Server subscribes: handles notification + calendar creation
```

### How To Fix (simpler for college project)
Accept the coupling but make it resilient — wrap each call in try/catch so a
notification failure doesn't fail the announcement save:
```typescript
// ✅ At minimum — don't let notification failure abort the main operation
await announcement.save();

// Try to notify but don't fail if it errors
try {
  await axios.post(`${config.baseUrl}/api/v1/notification`, { ... });
} catch (err) {
  console.error("Failed to send notification, continuing:", err);
}
```

---

## ARC-002: Entire middleware stack duplicated from main server
**Status:** [PENDING]
**Files:**
- `src/db/DbConnect.ts` — exact copy
- `src/errors/customError.ts` — exact copy
- `src/middleware/auth.middleware.ts` — exact copy
- `src/middleware/errorHandler.ts` — exact copy
- `src/middleware/notFound.ts` — exact copy
**Severity:** 🟡 Medium

### What Was Bad
Any bug fix or change to auth logic in the main server must also be manually applied here.
Already out of sync risk — if main server adds a new role, this file won't know.

### How To Fix (proper)
Create a shared npm package `@nextofficeflow/shared`:
```
packages/
  shared/
    src/
      middleware/
        auth.middleware.ts
        errorHandler.ts
        notFound.ts
      errors/
        customError.ts
      db/
        DbConnect.ts
```

### How To Fix (simpler)
At minimum, add a comment warning that these files are duplicates and must be
kept in sync with the main server. Document the shared JWT secret dependency.

---

## ARC-003: `utils/utils.ts` is identical to main server's `utils/helper.ts`
**Status:** [PENDING]
**Files:**
- `src/utils/utils.ts` — `dateFormatter()` function
- Main Server: `src/utils/helper.ts` — same `dateFormatter()` function
**Severity:** 🟡 Low

### What Was Bad
The same function is defined twice in two different services with different file names.

### How To Fix
Part of the shared package solution above (ARC-002). Both services would import from
`@nextofficeflow/shared/utils`.

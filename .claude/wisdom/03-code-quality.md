# Code Quality Issues — NextOfficeFlow Announcement Service

---

## QUA-001: `modals/` should be `models/`
**Status:** [PENDING]
**File:** `src/modals/` directory
**Severity:** 🟡 Medium

### What Was Bad
Same as main server issue QUA-001. "Modals" = UI popups. This is a data model.

### How To Fix
```bash
mv src/modals src/models
```
Update the import in `src/controllers/announcement.ts`.

---

## QUA-002: `findByIdAndRemove` is deprecated
**Status:** [PENDING]
**File:** `src/controllers/announcement.ts:197`
**Severity:** 🟠 High

### What Was Bad
```typescript
// ❌ Deprecated since Mongoose 6, removed in Mongoose 8
const announcement = await Announcement.findByIdAndRemove(announcementId);
```

### How To Fix
```typescript
// ✅
const announcement = await Announcement.findByIdAndDelete(announcementId);
```

---

## QUA-003: `baseUrl` config key is not obvious — needs documentation
**Status:** [PENDING]
**File:** `src/config/config.ts:14`, `.env.example`
**Severity:** 🟡 Low

### What Was Bad
The config has a `baseUrl` field but it's not obvious what URL it points to:
```typescript
const baseUrl = process.env.baseUrl;  // What is this?
```
It's actually the main server URL (for HTTP callbacks). Anyone setting up this service
wouldn't know to set it.

### How To Fix
Rename to be explicit:
```typescript
const MAIN_SERVER_URL = process.env.MAIN_SERVER_URL;
export const config = {
  ...
  mainServerUrl: MAIN_SERVER_URL,  // clear what this is
};
```
Update `.env.example`:
```
MAIN_SERVER_URL=http://localhost:5002  # URL of the main NextOfficeFlow server
```

---

## QUA-004: Routes use bare `/` — confusing without gateway context
**Status:** [PENDING]
**File:** `src/routes/index.ts:22-33`
**Severity:** 🟡 Low

### What Was Bad
```typescript
// The route file shows:
router.route("/").post(...).get(...)
router.route("/:announcementId").get(...)

// But the actual API path (via gateway) is:
// POST /api/v1/announcement
// GET  /api/v1/announcement/:id
```
Reading the route file alone, you'd think the endpoint is just `/`.

### How To Fix
Add a comment at the top of the route file explaining the gateway prefix:
```typescript
/**
 * Routes for Announcement Service
 * Gateway mounts this at: /api/v1/announcement
 * So GET "/" here = GET /api/v1/announcement from the client
 */
```

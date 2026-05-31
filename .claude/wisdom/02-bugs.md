# Bugs — NextOfficeFlow Announcement Service

---

## BUG-001: `userId` stored as plain String, not ObjectId
**Status:** [PENDING]
**File:** `src/modals/announcement.ts:14`
**Severity:** 🟠 High

### What Was Bad
```typescript
// ❌ userId is just a String — can't use populate(), no ref validation
const announcementSchema = new mongoose.Schema({
  userId: { type: String, required: true },  // ← should be ObjectId ref
  ...
});
```
Because it's a plain string, Mongoose can't validate it's a real User ID, and
`populate()` won't work on it.

### How To Fix
```typescript
// ✅
userId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  required: true,
},
```
Note: This requires a data migration for existing announcements if any are stored.

---

## BUG-002: `endDate` typed as `String` in schema, should be `Date`
**Status:** [PENDING]
**File:** `src/modals/announcement.ts:19`
**Severity:** 🟡 Medium

### What Was Bad
```typescript
// ❌ String type means date comparison/sorting won't work correctly
endDate: { type: String },
```
Dates stored as strings sort lexicographically, not chronologically.

### How To Fix
```typescript
// ✅
endDate: { type: Date },
```

---

## BUG-003: Unused `response` variable in `createAnnouncement`
**Status:** [PENDING]
**File:** `src/controllers/announcement.ts:29-46`
**Severity:** 🟡 Low

### What Was Bad
```typescript
// ❌ response assigned but never used
try {
  const response = await axios.post(`${config.baseUrl}/api/v1/event`, { ... });
} catch (error) { ... }
```

### How To Fix
```typescript
// ✅ If you don't need the result, just call without assigning
await axios.post(`${config.baseUrl}/api/v1/event`, { ... });
```

---

## BUG-004: `notification` variable unused in update/delete
**Status:** [PENDING]
**Files:**
- `src/controllers/announcement.ts:181` (`updateAnnouncement`)
- `src/controllers/announcement.ts:204` (`deleteAnnouncement`)
**Severity:** 🟡 Low

### What Was Bad
```typescript
// ❌ The response is assigned but never checked or used
const notification = await axios.post(`${config.baseUrl}/api/v1/notification`, { ... });
```

### How To Fix
Either check the result or just don't assign:
```typescript
// ✅
await axios.post(`${config.baseUrl}/api/v1/notification`, { ... });
```

---

## BUG-005: `getAllAnnouncements` — HTTP call per announcement (N+1 over HTTP)
**Status:** [PENDING]
**File:** `src/controllers/announcement.ts:100-125`
**Severity:** 🔴 Critical

### What Was Bad
```typescript
// ❌ One HTTP request to main server per announcement — catastrophically slow
const announcements = await Promise.all(
  allAnnouncements.map(async (announcement) => {
    const { data } = await axios.get(
      `${config.baseUrl}/api/v1/user/information/${announcement.userId}`,  // N HTTP calls!
    );
    return { ...announcement.toJSON(), employeeName: data.data?.name };
  })
);
```
10 announcements = 10 HTTP round trips. 100 announcements = 100 HTTP round trips.

### How To Fix
Option A: Store `employeeName` in the Announcement document at creation time (denormalization):
```typescript
// When creating: save the name alongside the userId
const announcement = new Announcement({
  userId,
  employeeName: req.body.createdByName,  // pass from client or look up once
  ...
});
```

Option B: Add a batch employee lookup endpoint to main server, then fetch all in one call.

Option C: If `userId` is fixed to ObjectId (BUG-001 fix), use populate with a shared DB connection.

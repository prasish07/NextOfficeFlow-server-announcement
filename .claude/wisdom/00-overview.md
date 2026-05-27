# Wisdom Overview — NextOfficeFlow Announcement Service

This folder tracks every issue found in this service.

## Status Tags
- `[PENDING]` — Found, not yet fixed
- `[FIXED]` — Fixed, see changelog.md
- `[WONTFIX]` — Acknowledged, intentionally not fixing

---

## Issue Index

### 🔴 Architecture Issues  (`01-architecture.md`)
| ID | Issue | Status |
|----|-------|--------|
| ARC-001 | Service makes HTTP callbacks to main server — breaks microservice isolation | [PENDING] |
| ARC-002 | Entire middleware stack duplicated from main server (no shared lib) | [PENDING] |
| ARC-003 | `utils/utils.ts` is identical to main server's `utils/helper.ts` | [PENDING] |

### 🟠 Bugs  (`02-bugs.md`)
| ID | Issue | Status |
|----|-------|--------|
| BUG-001 | Announcement `userId` stored as plain `String` not `ObjectId` — no ref population | [PENDING] |
| BUG-002 | `endDate` field typed as `String` in schema — should be `Date` | [PENDING] |
| BUG-003 | Unused `response` variable in `createAnnouncement` calendar block | [PENDING] |
| BUG-004 | `notification` variable unused in `updateAnnouncement` and `deleteAnnouncement` | [PENDING] |
| BUG-005 | getAllAnnouncements N+1: HTTP call to main server per announcement | [PENDING] |

### 🟡 Code Quality  (`03-code-quality.md`)
| ID | Issue | Status |
|----|-------|--------|
| QUA-001 | `modals/` should be `models/` | [PENDING] |
| QUA-002 | `findByIdAndRemove` deprecated — should be `findByIdAndDelete` | [PENDING] |
| QUA-003 | No `.env` in repo — only `.env.example` (good), but `baseUrl` key not obvious | [PENDING] |
| QUA-004 | Announcement routes use `/` base — confusing when reading route file alone | [PENDING] |

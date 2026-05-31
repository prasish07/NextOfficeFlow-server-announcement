# NextOfficeFlow — Announcement Microservice

## What This Service Does
A **separate microservice** that handles all announcement-related operations.
Isolated from the main server so announcements can be deployed/scaled independently.

- Runs on: **port 5001** (dev)
- Accessed via: Gateway on port 5000 (prefix `/api/v1/announcement`)
- Database: MongoDB (its own connection, same DB cluster)

---

## System Architecture

```
Browser / Frontend (3000)
        │
        ▼
  Gateway (5000)
    └── /api/v1/announcement  → THIS SERVICE (5001)
                                        │
                              ┌─────────┴──────────┐
                              ▼                    ▼
                          MongoDB        Main Server (5002)  ← called via HTTP for
                                                               employee info & notifications
```

> ⚠️ **Tight Coupling Issue**: This service makes HTTP calls back to the main server
> for employee lookups and notification creation. This defeats the microservice isolation.
> See `.claude/wisdom/03-code-quality.md` for details.

---

## Tech Stack

| Layer | Library |
|---|---|
| Framework | Express.js 4 |
| Language | TypeScript → compiled to `dist/` |
| Database | MongoDB via Mongoose |
| Auth | JWT (same secret as main server) |
| Email | Nodemailer |
| HTTP Client | axios (calls back to main server) |
| Security | helmet, cors |
| Start | `npm start` → concurrently runs `tsc -w` + `nodemon dist/app.js` |

---

## Folder & File Map

```
src/
├── app.ts                        # Entry point: Express setup, DB connect, server start
│                                 # No cron jobs (unlike main server)
│
├── config/
│   └── config.ts                 # Loads env vars → exports typed `config` object
│                                 # Keys: mongo.url, server.port(5001), jwt.secret,
│                                 #       email, password, baseUrl (main server URL!)
│                                 # Note: `baseUrl` = main server address for HTTP callbacks
│
├── controllers/
│   └── announcement.ts           # All announcement logic in ONE file
│                                 # Functions:
│                                 #   createAnnouncement  — save + optionally add to calendar + notify all
│                                 #   getAllAnnouncements — list with employee info via HTTP
│                                 #   getAnnouncement     — single with employee info via HTTP
│                                 #   updateAnnouncement  — update + notify all via HTTP
│                                 #   deleteAnnouncement  — delete + notify all via HTTP
│
├── db/
│   └── DbConnect.ts              # Identical copy of main server's DbConnect.ts
│
├── errors/
│   └── customError.ts            # Identical copy of main server's customError.ts
│
├── middleware/
│   ├── auth.middleware.ts        # Identical copy of main server's auth.middleware.ts
│   │                             # validateToken, authorizePermission, CustomerRequestInterface
│   ├── errorHandler.ts           # Identical copy of main server's errorHandler.ts
│   └── notFound.ts               # Identical copy of main server's notFound.ts
│
├── modals/                       ⚠️ TYPO — should be `models/`
│   └── announcement.ts           # Announcement { userId, content, date, title, endDate, createdAt, updatedAt, eventId }
│
├── routes/
│   └── index.ts                  # All routes in one file (small service, acceptable)
│                                 # Note: routes are relative (no /api/v1 prefix — gateway adds it)
│                                 # GET  /about             → health check
│                                 # POST /                  → createAnnouncement  (admin, HR)
│                                 # GET  /                  → getAllAnnouncements (token)
│                                 # GET  /:announcementId   → getAnnouncement     (token)
│                                 # PUT  /:announcementId   → updateAnnouncement  (admin, HR)
│                                 # DELETE /:announcementId → deleteAnnouncement  (admin, HR)
│
└── utils/
    ├── mailTransporter.ts        # Same as main server — Nodemailer setup, sentEmail
    └── utils.ts                  # dateFormatter(date) → "Jan 1, 2024" string
                                  # Same as main server's helper.ts — duplicate
```

---

## Complete API Endpoint Map

All routes are prefixed `/api/v1/announcement` by the gateway.

| Method | Path (after gateway prefix) | Handler | Guards |
|--------|----------------------------|---------|--------|
| GET | `/about` | inline | public |
| POST | `/` | `createAnnouncement` | admin, HR |
| GET | `/` | `getAllAnnouncements` | token |
| GET | `/:announcementId` | `getAnnouncement` | token |
| PUT | `/:announcementId` | `updateAnnouncement` | admin, HR |
| DELETE | `/:announcementId` | `deleteAnnouncement` | admin, HR |

---

## Data Model

```typescript
// modals/announcement.ts
Announcement {
  userId:     String (not ObjectId ref — ⚠️ should be ObjectId)
  content:    String  // HTML content (rich text)
  date:       Date    // start date of announcement
  title:      String
  endDate:    String  // ⚠️ should be Date, not String
  createdAt:  Date
  updatedAt:  Date
  eventId:    String  // linked calendar event ID (if added to calendar)
}
```

---

## How `createAnnouncement` Works (Flow)

```
1. Save Announcement to MongoDB
2. If addToCalender === "yes":
   → POST {main server}/api/v1/event   (create calendar event)
3. POST {main server}/api/v1/notification (notify all users)
4. GET  {main server}/api/v1/employee   (get all employees for email)
5. sentEmail() to each employee
```

---

## Duplicated Code from Main Server
These files are exact copies and should be shared via a package or shared lib:
- `src/db/DbConnect.ts`
- `src/errors/customError.ts`
- `src/middleware/auth.middleware.ts`
- `src/middleware/errorHandler.ts`
- `src/middleware/notFound.ts`
- `src/utils/mailTransporter.ts`
- `src/utils/utils.ts` (same as main server's `helper.ts`)

---

## Known Issues
See `.claude/wisdom/` for full tracked issue list.
Quick summary:
- `modals/` should be `models/` (naming)
- Announcement service calls back to main server — breaks microservice isolation
- `endDate` field typed as `String` in schema, should be `Date`
- `userId` stored as plain `String` not `ObjectId` ref
- All middleware/utils duplicated from main server (no shared lib)
- `notification.save()` pattern: notification sent via HTTP POST here (ok), but no retry on failure

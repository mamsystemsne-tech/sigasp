# API Contracts — TEMPLATE

Base URL: `/api`. Protected routes require `Authorization: Bearer <session-token>`. Timestamps use ISO 8601. Errors use Nest's `{ statusCode, message, error }` envelope; `404` also covers a resource owned by another user, avoiding data disclosure.

## Authentication and profile

| Method | Route | Body / response | Authorization |
|---|---|---|---|
| POST | `/auth/signup` | `{name,email,password}` → `{user,token,expiresAt}`; password min. 12 chars | public |
| POST | `/auth/login` | `{email,password}` → `{user,token,expiresAt}` | public |
| POST | `/auth/logout` | → `{success:true}` | active session |
| GET | `/auth/me`, `/users/me` | public user profile | active session |
| PATCH | `/users/me` | `{name?,email?,phone?}` → profile | current user only |

## Resource APIs

`limit` (1–100) and `offset` (>=0) paginate the list endpoints. Responses are `{items,limit,offset}` unless noted. Invalid input is `400`; missing, revoked, or expired sessions are `401`.

| Method | Route | Request / response | Authorization |
|---|---|---|---|
| GET / POST | `/invoices?status&limit&offset` | own invoices / `{number,client,amount,status?,issuedOn?}` | owner |
| GET / PATCH | `/invoices/:id` | invoice / `{client?,status?}` | owner |
| GET / POST | `/messages?limit&offset` | received messages / `{recipientId,subject,body}` | recipient / sender |
| GET | `/messages/:id` | message | sender or recipient |
| PATCH | `/messages/:id/read` | message | recipient only |
| GET / POST | `/calendar/events?from&to` | `{items}` / `{title,description?,startsAt,endsAt}` | event owner |
| GET / PATCH / DELETE | `/calendar/events/:id` | event / update / `{success:true}` | event owner |
| GET / POST | `/contacts` | own contacts / `{name,email?,status?}` | owner |
| GET / POST | `/chat/conversations/:peerId/messages?limit&offset` | direct history / `{body}` | conversation participant |
| GET | `/dashboard/summary` | `{invoiceTotal,unreadMessages,contacts,upcomingEvents}` | current user |
| GET | `/dashboard/v2` | `{summary,monthlySales,salesStatus,authors,products}` for the current owner | current user |
| GET | `/dashboard/v3` | `{summary,networkStats,products}` for the current owner | current user |
| GET | `/dashboard/v4` | `{summary,currentMonth,currentWeek,lastMonth,monthlySales,products}` for the current owner | current user |

IDs are UUIDs, except a user-facing invoice `number`. Password hashes and session/token hashes are never returned.

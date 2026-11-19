# Matrice de traçabilité Gull → TEMPLATE

| Source Gull / domaine | Cible TEMPLATE | Validation | Statut |
|---|---|---|---|
| Sidebar Large / Admin Layout | `apps/web/components/layout/AppShell.jsx` + `Sidebar.jsx` | navigation + E2E | IMPLEMENTED |
| Topbar | `apps/web/components/layout/Topbar.jsx` | responsive | IMPLEMENTED |
| Dashboard | `apps/web/app/dashboard/*` | visual + E2E | MIGRATION |
| UI Kits | `apps/web/app/uikits/*` | unit + visual | MIGRATION |
| Forms | `apps/web/app/forms/*` | validation + keyboard | MIGRATION |
| Invoice | `apps/web/app/invoice/*` | API + E2E | MIGRATION |
| Inbox | `apps/web/app/inbox/*` | API + E2E | MIGRATION |
| Calendar | `apps/web/app/calendar/*` | interaction + E2E | MIGRATION |
| Chat | `apps/web/app/chat/*` | interaction + E2E | MIGRATION |
| Tables | `apps/web/app/tables/*` | sorting/filter/pagination | MIGRATION |
| Profile | `apps/web/app/pages/profile/*` | API + accessibility | MIGRATION |
| Sessions | `apps/web/app/sessions/*` | auth E2E | MIGRATION |
| 404 | `apps/web/app/others/404/*` | E2E | MIGRATION |
| Assets | `apps/web/public/gull-assets/` | asset manifest | IMPLEMENTED |
| Navigation service | `apps/web/lib/navigation.js` | unit | IMPLEMENTED |
| Health API | `apps/api/src/` | API test | IMPLEMENTED |
| Invoices | `apps/api/` | integration | MIGRATION |
| Messages | `apps/api/` | integration | MIGRATION |
| Contacts | `apps/api/` | integration | MIGRATION |

> Les statuts doivent être actualisés pendant les TASK-001 → TASK-050 ; `MIGRATION` ne signifie pas que le comportement complet est accepté.

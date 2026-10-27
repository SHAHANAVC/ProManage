# ProManage Developer & AI Assistant Guide (AGENTS.md)

Welcome to the **ProManage** enterprise ERP & management repository for **TryCode** & **Nexus** institutes.

---

## 1. Technology Stack

* **Frontend**: React 19 (`react`, `react-dom`), Vite 5, React Router DOM 7, React-Bootstrap, Bootstrap Icons.
* **Backend**: Node.js (ES Modules), Express 5, Mongoose 8, JWT (`jsonwebtoken`), Bcrypt, Nodemailer.
* **Security & Hardening**: Helmet, Express Rate Limit, Zod request validation, MongoDB TTL indexing.
* **Reporting & Exports**: `jsPDF`, `jspdf-autotable`, `html2canvas`, `xlsx`, `qrcode.react`.
* **Testing**: Jest + Supertest (Backend), Vitest + React Testing Library (Frontend).

---

## 2. Directory Architecture & Layering

```
ProManage/
├── frontend/                   # Frontend Single Page Application (React + Vite)
│   ├── src/
│   │   ├── api.jsx             # Central Axios instance with token refresh interceptors
│   │   ├── components/
│   │   │   ├── admin/          # Admin management views, modals, forms & PDF generator
│   │   │   ├── common/         # Shared components (Pagination, DailyUpdates, Modals)
│   │   │   ├── staffs/         # Staff dashboard, projects, client tasks
│   │   │   ├── superadmin/     # SuperAdmin panel & system views
│   │   │   └── TeamLead/       # Team lead dashboard & review pages
│   │   ├── context/            # AuthContext, ThemeContext, KTUContext
│   │   ├── constants/          # College directories and technology master lists
│   │   └── pages/              # Public admissions (KTU registration)
├── server/                     # Backend API Service (Express + MongoDB)
│   ├── config/                 # Database connection (db.js)
│   ├── controllers/            # Thin HTTP controllers (parse request, call services)
│   ├── services/               # Core business algorithms, financial transactions & counters
│   ├── models/                 # Mongoose schemas (Staff, Student, Payment, Task, Client, Counter)
│   ├── middleware/             # authMiddleware, validateMiddleware, errorMiddleware
│   ├── routes/                 # Express REST endpoint declarations
│   ├── utils/                  # apiResponse, tokenService, sanitize, logger, getChangedFields
│   ├── validators/             # Zod schema validation definitions
│   └── tests/                  # Jest + Supertest integration tests
└── scripts/
    └── verify.js               # Full pre-commit & pre-push automated verification script
```

---

## 3. Security & Coding Rules for Developers and AI Agents

### 1. Mandatory Route Protection
* Any mutation endpoint (`POST`, `PUT`, `PATCH`, `DELETE`) on staff, registration, payment, or settings records **must** be guarded with `protect` and `authorize(...)`.
* Never trust client-side role checks for security; backend enforcement is mandatory.

### 2. Sensitive Credential Handling
* The `password`, `resetPasswordOTP`, and `resetPasswordExpires` fields on [`Staff`](server/models/staff.js) use `select: false`.
* If an internal auth flow requires checking credentials, explicitly append `.select("+password")` or `.select("+resetPasswordOTP +resetPasswordExpires")`.
* Passwords must never be returned in API response payloads.

### 3. Password Hashing
* Passwords must be hashed automatically via the Mongoose `pre('save')` hook using `this.isModified('password')`.
* Do not perform manual double hashing inside controller handlers.

### 4. Sequential ID Generation
* Custom sequence IDs (`TRY26...`, `NEX26...`, `ACIT26...`, `KTU-...`) must be generated via the atomic [`Counter`](server/models/Counter.js) model (`Counter.getNextSequence(...)`).
* Never pull full collections into memory with `Math.max()` to avoid concurrency race conditions.

### 5. Multi-Document Financial Transactions
* Financial updates (payments, client/student balances, discounts) must execute within Mongoose sessions to guarantee atomicity.

### 6. Sanitizing Search Inputs
* Always sanitize user-supplied search parameters with [`escapeRegex(str)`](server/utils/sanitize.js) before constructing regular expressions.

---

## 4. Verification & Testing Commands

To verify code changes and build safety before committing:

```bash
# 1. Run the all-in-one verification check (Frontend build + Backend syntax check)
node scripts/verify.js

# 2. Run backend integration tests
cd server
npm test

# 3. Run frontend unit tests
cd frontend
npm test
```

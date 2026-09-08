# ProManage Expense Tracker — Technical & Functional Specification Document

## 1. Executive Summary

The **ProManage Expense Tracker** is an enterprise financial auditing and expense logging sub-system designed for **TryCode** & **Nexus**. It enables administrative stakeholders to record, categorize, track, analyze, and export day-to-day organizational operational expenditures with complete accountability, role-based security, and real-time analytical metrics.

---

## 2. Target Roles & Permission Matrix

The Expense Tracker is restricted strictly to executive and administrative tiers. Other staff (e.g., standard staff, instructors, external clients, or students) are denied access at both the API routing layer and frontend navigation guards.

| Role | View Records | Add Expense | Edit Expense | Delete Expense | Export (PDF/Excel) | View Financial Analytics |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **SuperAdmin** | ✅ Full Access | ✅ Allowed | ✅ Allowed | ✅ Allowed | ✅ Allowed | ✅ Full Analytics |
| **Admin** | ✅ Full Access | ✅ Allowed | ✅ Allowed | ✅ Allowed | ✅ Allowed | ✅ Full Analytics |
| **Administrative** | ✅ Full Access | ✅ Allowed | ❌ Denied (403) | ❌ Denied (403) | ✅ Allowed | ✅ Full Analytics |
| **TeamLead / Staff** | ❌ Blocked (403) | ❌ Blocked | ❌ Blocked | ❌ Blocked | ❌ Blocked | ❌ Blocked |

> [!IMPORTANT]
> - **Edit & Delete Access**: Strictly guarded by `authorize("superAdmin", "admin")`. The `administrative` role can only add and view expenses.
> - **Audit Trail / Edit Log**: Every edit AND deletion captures full audit records. Deletions utilize a soft-delete mechanism (`isDeleted: true`), preserving the original record, who deleted it, when, and the amount, making it permanently trackable in **SuperAdmin Edit Logs** (`SuperadminEditLogs.jsx` & `/api/staff/audit-logs`).
> - **SuperAdmin Notifications**: When an expense is edited OR deleted, an instant alert notification is sent to all SuperAdmins via `notifySuperAdmins`.

---

## 3. Data Dictionary & Schema Specifications

The Mongoose model is structured under `Expense` with automatic indexation for fast retrieval, range querying, and aggregations.

### Field Definitions

| Field Name | Type | Mandatory | Default / Constraints | Description |
| :--- | :--- | :---: | :--- | :--- |
| `date` | `Date` | **Yes** | `Date.now` | The actual date the expenditure was incurred. |
| `category` | `String` | **Yes** | Trimmed string | Classification of expenditure (e.g., Rent, Utilities, Office Supplies). |
| `company` | `String` | **Yes** | Enum: `["trycode", "nexus", "other"]` | The institution/entity to which the expense belongs. |
| `amount` | `Number` | **Yes** | `min: 0.01` | Monetary amount in INR (₹). Negative or 0 values rejected. |
| `paymentMethod` | `String` | **Yes** | Enum: `["cash", "gpay", "bank", "card", "other"]` | Payment channel utilized. |
| `gpayAccount` | `String` | Conditionally | Enum: `["nsib", "tsib", "other"]` | Source account when paymentMethod is `gpay`. Defaults to `nsib` for Nexus and `tsib` for TryCode. |
| `otherAccount` | `String` | Conditionally | Trimmed string | Custom bank/account name when `gpayAccount` is `other`. |
| `remark` | `String` | No | Empty string | Contextual description, vendor details, or item specifics. |
| `createdBy` | `ObjectId` | **Yes** | References `Staff` model | Database ID of the staff member logging the expense. |
| `createdByName`| `String` | **Yes** | Set from authenticated session | Full name of the user who recorded the entry. |
| `createdByRole`| `String` | **Yes** | Set from authenticated session | Role of the creator (`superAdmin`, `admin`, `administrative`). |
| `createdByEmail`| `String` | No | Set from authenticated session | Email address of the creator for communication/auditing. |
| `createdAt` | `Date` | **Yes** | Auto-generated timestamp | Exact system timestamp when the record was inserted. |
| `updatedAt` | `Date` | **Yes** | Auto-updated timestamp | Exact system timestamp of the last modification. |

### Indexes
```javascript
expenseSchema.index({ date: -1 });
expenseSchema.index({ company: 1, date: -1 });
expenseSchema.index({ category: 1 });
expenseSchema.index({ createdAt: -1 });
```

---

## 4. Architectural Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Admin / SuperAdmin / Administrative
    participant UI as ExpenseTracker.jsx (React)
    participant Auth as authMiddleware (JWT & Roles)
    participant Val as expenseValidator (Zod)
    participant Ctrl as expenseController
    participant Svc as expenseService
    participant DB as MongoDB (expenses collection)

    User->>UI: Fills Add Expense Form & Submits
    UI->>Auth: POST /api/expenses (Bearer Token + Payload)
    Auth->>Auth: Verify JWT & check role in [superAdmin, admin, administrative]
    alt Unauthorized Role
        Auth-->>UI: 403 Forbidden (User role not authorized)
    else Authorized
        Auth->>Val: Pass req.body to Zod validator
        Val->>Val: Validate date, amount > 0, category, company
        Val->>Ctrl: Validated Data + req.user
        Ctrl->>Svc: createExpense(data, req.user)
        Svc->>DB: Expense.create({...data, createdBy, createdByName, createdByRole})
        DB-->>Svc: Saved Document
        Svc-->>Ctrl: Formatted Expense Record
        Ctrl-->>UI: 201 Created JSON { success: true, data: expense }
        UI->>User: Toast notification & live table refresh
    end
```

---

## 5. REST API Specifications

Base Route: `/api/expenses`

### 1. List Expenses (Paginated & Filtered)
* **Endpoint**: `GET /api/expenses`
* **Access**: `superAdmin`, `admin`, `administrative`
* **Query Parameters**:
  * `page` (number, default: 1)
  * `limit` (number, default: 20)
  * `company` (string: `all`, `trycode`, `nexus`)
  * `category` (string, optional)
  * `startDate` (ISO string / `YYYY-MM-DD`, optional)
  * `endDate` (ISO string / `YYYY-MM-DD`, optional)
  * `search` (keyword matching remarks, category, or creator name)

### 2. Expense Statistical Summary
* **Endpoint**: `GET /api/expenses/stats`
* **Access**: `superAdmin`, `admin`, `administrative`
* **Query Parameters**: `company`, `startDate`, `endDate`

### 3. Unified Financial Cash Flow Overview (Income & Expense)
* **Endpoint**: `GET /api/expenses/financial-overview`
* **Access**: `superAdmin`, `admin`, `administrative`
* **Query Parameters**: `company`, `startDate`, `endDate`, `type` (`all`, `income`, `expense`), `search`, `page`, `limit`
* **Response**: Returns aggregated Revenue, Total Expenses, Net Profit/Loss, Company comparison (TryCode vs Nexus), and chronological merged transaction ledger.

### 4. Create Expense
* **Endpoint**: `POST /api/expenses`
* **Access**: `superAdmin`, `admin`, `administrative`

### 5. Update Expense
* **Endpoint**: `PUT /api/expenses/:id`
* **Access**: `superAdmin`, `admin`

### 6. Delete Expense
* **Endpoint**: `DELETE /api/expenses/:id`
* **Access**: `superAdmin`, `admin`

---

## 6. Frontend UI / UX Architecture

### 1. KPI Summary Banner
Located at the top of the Expense Tracker screen:
* **Total Expenses**: All-time aggregated expenditure.
* **This Month**: Filtered for current calendar month.
* **TryCode Total**: TryCode-specific expenditures.
* **Nexus Total**: Nexus-specific expenditures.
* **Today's Expense**: Real-time spending recorded today.

### 2. Interactive Filtering Toolbar
* **Search Field**: Live debounce search against remarks, category, and staff name.
* **Company Filter**: Quick toggle between `All`, `TryCode`, and `Nexus`.
* **Category Dropdown**: Pre-populated standard operational categories with custom option.
* **Date Filters**: Quick preset chips (`Today`, `This Week`, `This Month`, `All Time`) + Custom Date Range picker.

### 3. Reporting & Document Generation
* **Export to Excel (`.xlsx`)**: Formats dates, categories, company badges, amounts, remarks, creator details, and includes a summary row.
* **Export to PDF**: Professional tabular layout generated via `jsPDF` and `jspdf-autotable` branded with company headers, date range, and total expenditure sum.

### 4. Navigation Integration
* **Admin Panel (`Admin.jsx`)**: Sidebar item with icon `bi bi-cash-stack`.
* **SuperAdmin Panel (`Superadmin.jsx`)**: Sidebar item with icon `bi bi-cash-stack`.
* **Administrative Panel (`Administrative.jsx`)**: Sidebar item with icon `bi bi-cash-stack`.
* **Direct Deep-Link**: Accessible directly via `/expenses` for authenticated users with valid permissions.

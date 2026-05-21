# BankCore360 — End-to-End Flow

A retail banking platform built as Spring Cloud microservices behind a React SPA.
This README walks the **happy path** an interviewer cares about — from a customer
signing up to a loan getting disbursed — and names every service / role / decision
involved.

---

## Stack

| Layer | Choice |
| --- | --- |
| Frontend | React 18, React Router 6, TanStack Query 5, Axios, Vite |
| API edge | Spring Cloud Gateway (`api-gateway`) on port 9080 |
| Discovery | Netflix Eureka (`eureka-server`) on port 8761 |
| Config | Spring Cloud Config Server (`config-server`) on port 8888 |
| Services | `auth-service` 8087, `customer-service` 8082, `account-service` 8083, `transaction-service` 8084, `loan-service` 8085, `notification-service` 8086 |
| Inter-service | OpenFeign + Eureka load-balancer (`lb://service-name`) |
| Async | Kafka topic `notification-events` → notification-service consumer |
| Storage | MySQL per service (`auth_db`, `bankcore360_customer`, `bankcore360_accounts`, `transaction_db`, `bankcore360_loan`, `notification_db`) |
| AuthN/Z | JWT (HS256) signed by auth-service, validated per-service by `JwtAuthenticationFilter`, role check via Spring Security `@PreAuthorize` |

---

## Roles & what they can do

| Role | Scope | Can do |
| --- | --- | --- |
| **CUSTOMER** | self only | register, log in, view own profile, request a new account (`/account-requests/my`), cancel own request, view own accounts, view own transactions (`/transactions/me`), initiate `TRANSFER` / `SELF_TRANSFER`, apply for loan, view own loans + audit timeline |
| **CSR** (Customer Service Rep) | branch-scoped | view customers, update **KYC** status (PENDING → UNDER_REVIEW → APPROVED / REJECTED), view account requests, approve/reject account requests, perform `DEPOSIT`, view all transactions, view loans, attach **collateral** documents to loan applications |
| **BRANCH_MANAGER** | branch-scoped | everything CSR can do + view branch-level reports, view all loans across branch |
| **LOAN_MANAGER** (Loan Officer) | branch-scoped | only sees `Review Queue` and `All Loans` in sidebar — picks loans in `NEEDS_REVIEW`, takes `OFFICER_APPROVED` / `OFFICER_REJECTED` decision |
| **COMPLIANCE_OFFICER** | global | KYC oversight, view all customers and loans across branches (no branch filter) |
| **ADMIN** | global | everything above + register staff (`/admin/register-user`), manage branches, view deleted customers, soft-delete / restore customers |

Role gating is enforced **twice** — frontend `<ProtectedRoute>` for UX (redirect to `/403`), backend `@PreAuthorize` on every controller method for actual security. The frontend never trusts itself.

---

## End-to-end flow (numbered steps)

### 1. Customer Registration

**URL:** `/register` (public, pre-login)

1. Customer opens **Register as Customer** page.
2. Branch `<select>` is populated by `GET /branches/active` (public endpoint on auth-service) — only **active** branches are shown.
3. Customer fills: name, DOB, gender, nationality, email, phone, Aadhaar, PAN, address, branch, password.
4. **Frontend validation (in `RegisterPage.jsx`)** — runs per-field on blur + all fields on submit:
   - `firstName`/`lastName` non-empty
   - `email` matches `^[^\s@]+@[^\s@]+\.[^\s@]+$`
   - `phone` matches `^[6-9]\d{9}$` (10-digit Indian mobile)
   - `aadhar` matches `^[2-9][0-9]{11}$` (12 digits, leading digit 2–9 per UIDAI rules)
   - `pan` matches `^[A-Z]{5}[0-9]{4}[A-Z]$`
   - `pincode` matches `^[1-9][0-9]{5}$`
   - `password` ≥ 8 chars, `confirm` must match
   - `branchId` selected
5. POST to `/customers/register` → gateway → `customer-service`.
6. **Backend validation** in `CustomerRegistrationRequest.java` via Jakarta Bean Validation:
   - `@NotBlank`, `@Size(2,50)` on names
   - `@Past` on `dob`
   - `@Pattern` for Aadhaar / PAN / phone (server-side mirror of the regex above)
   - `@Email` on email
   - `@Valid List<AddressRequest>` for addresses
   - `@NotNull` on `branchId`
   - Field-level errors come back as `{ "fieldErrors": { … } }` and the page maps them onto the same inline error slots.
7. Customer row inserted in `bankcore360_customer.customer` with `kycStatus = PENDING`.
8. customer-service publishes `CUSTOMER_REGISTERED` event on Kafka → notification-service persists notification + sends welcome email.
9. customer-service calls **auth-service** (`POST /auth/internal/create-user`) to create the login credential row in `auth_db.users` linked by `userId`.
10. Toast: "Registration successful! Please log in." → redirect to `/login`.

**Validation is enforced at two layers**: frontend regex/required-field (fast feedback, no round-trip), backend Bean Validation annotations (the *real* gate — backend never trusts the frontend). A malformed request from Postman/curl still gets rejected at the controller boundary.

### 2. Customer Login

1. Customer opens `/login`, enters email + password.
2. POST `/auth/login` → auth-service.
3. Auth-service verifies the password (BCrypt), reads `user.role`, fetches `branchId` if any, and signs an HS256 JWT with claims `{ sub, userId, email, roles, branchId, userType, status, exp }`.
4. Response: `{ token, email, role, userId }`. Frontend `AuthContext.login()` stores in `localStorage.bc360_token` + `bc360_user`.
5. Every subsequent request flows through `client.js` axios interceptor → adds `Authorization: Bearer <token>`.
6. Sidebar renders the role-specific menu from `NAV[role]`. Customer sees: My Accounts, My Transactions, New Transaction, Account Requests, Apply for Loan, My Loans.

### 3. Account Request Submission + Notifications

**URL:** `/account-requests/my`

1. Customer clicks **Submit New Request**.
2. Modal opens: select account type (`SAVINGS` / `CURRENT` / `SALARY`), select branch (active branches dropdown), monthly income (only required for SALARY).
3. POST `/account-requests` → account-service.
4. Row stored in `account_request` with `status = PENDING`.
5. account-service publishes `ACCOUNT_REQUEST_SUBMITTED` event → notification-service:
   - Persists row to `notifications` (in-app bell).
   - For non-transaction events, also sends an email via SMTP.
6. Frontend `NotificationBell` polls `GET /notifications?customerId=…` every 30s → red badge with unread count → click reveals the dropdown.
7. Customer sees request in their list with `PENDING` badge until CSR acts.

### 4. CSR Login

1. Same `/auth/login` flow as customer, but the JWT carries `role = CSR` and a `branchId`.
2. Sidebar renders CSR menu: Dashboard, Customers, Accounts, Account Requests, Transactions, Loans.
3. Backend automatically scopes every CSR query by `branchId` from the JWT (`securityUtils.getCurrentBranchId()`).

### 5. Update KYC

**URL:** `/customers/kyc-status` (role: CSR / COMPLIANCE_OFFICER / ADMIN)

1. CSR opens KYC Status page → `GET /customers` (branch-filtered for CSR).
2. Filters by status (PENDING, UNDER_REVIEW, APPROVED, REJECTED).
3. Clicks **Update KYC** on a row → modal opens.
4. Selects new status; if `REJECTED`, a rejection reason is **mandatory** (validated both client-side and via `BusinessException` on the server).
5. PATCH `/customers/{id}/kyc` → customer-service validates the request, updates the row.
6. customer-service publishes `KYC_APPROVED` / `KYC_REJECTED` event → notification-service emails the customer + lands in their bell.
7. Frontend mutation `onSuccess` patches the cached query data via `setQueryData` so the row reflects the new status the moment the modal closes — then invalidates so any filtered view (e.g., "Pending" filter no longer matches an APPROVED customer) refetches.

### 6. View Pending Account Requests

**URL:** `/account-requests` (role: CSR / BRANCH_MANAGER / ADMIN)

1. CSR opens **Account Requests** → `GET /account-requests?status=PENDING`.
2. Sees branch-scoped table: customer name, requested account type, requested branch, monthly income (SALARY only), submitted-at, status.
3. CSR can click a row to see customer details and KYC status before deciding.

### 7. Approve or Reject Account Request

1. Approve flow:
   - PATCH `/account-requests/{id}/approve` with `{ initialDeposit }`.
   - account-service creates the actual `account` row (account number generated), debits the initial deposit (if any), sets request `status = APPROVED`.
   - Publishes `ACCOUNT_CREATED` event → notification → email + bell entry.
2. Reject flow:
   - PATCH `/account-requests/{id}/reject` with `{ rejectionReason }`.
   - Updates request `status = REJECTED`, attaches reason.
   - Publishes `ACCOUNT_REQUEST_REJECTED` event.
3. The same query key the customer's "My Requests" page polls is invalidated → customer sees their status flip without refreshing the tab.

### 8. Customer Login (again, post-KYC + account creation)

Same login flow as #2. JWT is re-issued. The Dashboard now shows the new account's balance + recent transactions widget; sidebar entries for Transactions and Loans are functional.

### 9. Actions a customer can perform

- **Dashboard** — view aggregated balance, recent transactions, KYC status badge.
- **My Accounts** — list every owned account, click a card to drill into `AccountDetailPage` (balance, transactions for *this account*, status: ACTIVE / FROZEN / CLOSED).
- **New Transaction** — initiate `TRANSFER` (to another customer's account) or `SELF_TRANSFER` (between two of your own accounts).
- **My Transactions** — full ledger across all owned accounts with filters (date range, type, account).
- **Account Requests** — submit / cancel pending requests for additional accounts.
- **Apply for Loan** — multi-step loan application wizard.
- **My Loans** — list, drill into `MyLoanDetailPage` showing the **decision timeline**.

### 10. New Transaction + My Transactions

**New Transaction (`/transactions/new`)**

1. Customer selects `Transfer` or `Self Transfer`.
2. Picks **From Account** (dropdown of own accounts), enters destination (account number for TRANSFER, second own account for SELF_TRANSFER), amount, description.
3. Frontend client-side validation: amount > 0, from ≠ to, balance preview.
4. POST `/transactions` → transaction-service.
5. transaction-service runs the **hard-fail check** (account BLOCKED / CLOSED), then the **balance check**:
   - `balance < amount` → row saved with `status = BOUNCED`, bounce counter incremented, fire-and-forget signal sent to **loan-service** (`POST /loans/internal/recompute`) so loan-eligibility metrics get refreshed.
   - Otherwise → account-service `updateBalance(DEBIT)` on sender + `updateBalance(CREDIT)` on receiver → `status = SUCCESS`.
6. Notification events: `TRANSACTION_SUCCESS` / `TRANSACTION_BOUNCED` / `TRANSACTION_FAILED` published to both sender and receiver (where applicable). Stored as bell entries; email is **skipped** for transaction events to avoid mail-flood.

**My Transactions (`/transactions/me`)** — filters available:

- **Account** dropdown (filter to one of your accounts)
- **From Date / To Date** (server-side `GET /transactions/history/date-range`)
- **Type** (`TRANSFER` / `SELF_TRANSFER`)

The page also computes **Total Credits** and **Total Debits**, both of which only count rows where `status = SUCCESS` (BOUNCED and FAILED don't move money). `totalDebits` further restricts to `transactionType = TRANSFER` because SELF_TRANSFER doesn't reduce the customer's net balance — it just shuffles money between their own accounts.

### 11. Apply Loan

**URL:** `/loans/apply` (role: CUSTOMER)

**Loan types (`LoanType` enum):**
- `SALARY_UNSECURED` — unsecured, eligibility based on salary credits + account behaviour
- `SECURED_COLLATERAL` — secured by collateral document, eligibility based on collateral value
- `CAR_LOAN` — requires vehicle as collateral
- `HOME_LOAN` — requires property as collateral
- `STUDY_LOAN` — income or guarantor based

**Flow:**

1. Multi-step wizard captures: loan type, principal, tenure (months), purpose, collateral details (only required for `SECURED_COLLATERAL` / `CAR_LOAN` / `HOME_LOAN`).
2. POST `/loans/apply` → loan-service.
3. Loan row inserted with `state = SUBMITTED`.
4. loan-service calls **rule engine** (`RuleEngineService`) which evaluates:
   - Customer profile via Feign to `customer-service` (KYC must be APPROVED)
   - Account loan-profile metrics via Feign to `account-service` (avg balance, account age, salary credits)
   - Behavioural metrics via Feign to `transaction-service` (bounce count, EMI obligation, cash-inflow variance)
   - Collateral validity (if applicable) via `CollateralPolicy`
5. Engine produces a `DecisionType`:
   - `AUTO_APPROVE` → state = `AUTO_APPROVED` → straight to `DISBURSED` after manager sign-off (or auto if amount under threshold).
   - `AUTO_REJECT` → state = `AUTO_REJECTED`, reason captured in `LoanAuditLog`.
   - `NEEDS_REVIEW` → state = `NEEDS_REVIEW`, lands in the **Loan Officer review queue**.
6. If collateral fails policy check (e.g. value < principal × LTV ratio) → state = `COLLATERAL_REJECTED` immediately, never touches the rule engine.
7. Decision + reasoning saved to `loan_audit_log` (every state change is timestamped + attributed).
8. Notification event `LOAN_APPROVED` / `LOAN_REJECTED` published.

**Loan approval types (`LoanState` flow):**

```
SUBMITTED ──▶ COLLATERAL_REJECTED                (instant collateral fail)
SUBMITTED ──▶ AUTO_APPROVED ──▶ DISBURSED        (clean profile, under threshold)
SUBMITTED ──▶ AUTO_REJECTED                      (engine says no)
SUBMITTED ──▶ NEEDS_REVIEW ──▶ OFFICER_APPROVED ──▶ DISBURSED
                            └▶ OFFICER_REJECTED
DISBURSED  ──▶ CLOSED                            (fully repaid)
DISBURSED  ──▶ DEFAULTED                         (missed payments threshold)
```

### 12. Loan Officer Login + Decision on `NEEDS_REVIEW`

**URL:** `/officer/loans/review-queue` (role: LOAN_MANAGER / ADMIN)

1. Officer logs in. Sidebar shows only Dashboard, Review Queue, All Loans.
2. Opens **Review Queue** → `GET /loans?state=NEEDS_REVIEW` (branch-scoped for LOAN_MANAGER).
3. Clicks a loan → `LoanDecisionPage`:
   - Reads loan details + rule-engine evaluation (`LoanRuleEvaluation`) + collateral docs + customer + account profile in one aggregate view (`LoanApplicationAggregator`).
   - Shows the **suggested decision** (engine's reasoning) so the officer doesn't have to re-derive it.
4. Officer picks **Approve** or **Reject**, attaches notes.
5. PATCH `/officer/loans/{id}/decision` with `{ decision: OFFICER_APPROVED|OFFICER_REJECTED, notes }`.
6. loan-service updates state, writes an entry to `loan_audit_log`, publishes `LOAN_APPROVED` / `LOAN_REJECTED`.

### 13. Customer Login → My Loans + Timeline

**URL:** `/loans/my`

1. Customer logs in → clicks **My Loans**.
2. Sees a list of every loan they've ever applied for with current state badge.
3. Clicks one → **`MyLoanDetailPage`** shows:
   - Header: loan type, principal, tenure, EMI (computed via `EmiCalculator`), current state.
   - **Timeline** (the `Timeline` component) rendering every row from `loan_audit_log`:
     ```
     ● Submitted             2026-05-18 14:02
     ● Auto evaluated → NEEDS_REVIEW: bounce streak 3, manual check required
     ● Officer approved      2026-05-19 11:30  by jane.smith@bank.com
     ● Disbursed             2026-05-19 11:32  ₹500,000 credited to account 100023XXXX
     ```
4. Each `notification.type` (`LOAN_APPROVED`, `LOAN_REJECTED`, `LOAN_DUE`, `PAYMENT_FAILED`) also lands in the bell in real time (well, 30s poll).

---

## What to mention if asked about… (interview cheatsheet)

| Topic | One-liner answer |
| --- | --- |
| Why microservices? | Each banking domain (customer, account, transaction, loan, notification, auth) owns its data and scales independently. |
| Inter-service comms | Synchronous read/write via OpenFeign + Eureka discovery (`lb://service-name`), no hardcoded URLs. Asynchronous events via Kafka topic `notification-events`. |
| AuthN/Z | JWT issued by auth-service (HS256, 256-bit secret externalized to `JWT_SECRET` env var), validated **per-service** by each service's `JwtAuthenticationFilter` — no central session, no shared cache. |
| Why both `lb://` and Feign? | API-gateway uses `lb://` URIs in route definitions for browser→service traffic. Internal service→service traffic uses Feign clients whose `name=` attribute is resolved by the same load-balancer. |
| Config externalization | Spring Cloud Config Server serves per-service YAMLs (`<service-name>.yml`). Every service has `spring.config.import=optional:configserver:http://localhost:8888` so config-server outages don't block boot. Env vars override defaults (e.g. `JWT_SECRET`, `DB_PASSWORD`). |
| Resilience | Resilience4j circuit breaker on `customer-service → auth-service` Feign client. Fallback: `AuthClientFallback` throws a clear "Auth service unavailable" message to the user. Other paths fall back gracefully on failure (e.g., transaction bounce signal to loan-service is fire-and-forget). |
| Validation strategy | Two layers. Frontend regex/required-field validation for UX (fast inline errors). Backend Jakarta Bean Validation (`@Valid` + `@Pattern` / `@Size` / `@NotBlank` / `@Email`) for security — the *real* check, since anyone can craft a raw HTTP request. |
| Notifications | In-app bell (polled every 30s, customerId-keyed) + SMTP email for non-transaction events. No device push tokens (web-only app — would need service worker + VAPID for true push). |
| Frontend state | React Context for auth + theme (local UI state). TanStack Query for server state (cache, invalidation, refetch). No Redux. |
| RBAC enforcement | Frontend `<ProtectedRoute roles={…}>` for UX. Backend `@PreAuthorize("hasRole('X')")` for security. The frontend never trusts itself. |

---

## Local startup order

```
1. eureka-server   (8761)    — must be up first; everyone registers with it
2. config-server   (8888)    — needed by all services for spring.config.import
3. auth-service / customer-service / account-service / transaction-service /
   loan-service / notification-service / api-gateway      (any order)
```

`start-all.ps1` does this automatically. Eureka dashboard at <http://localhost:8761>, Swagger docs aggregated at <http://localhost:9080/swagger-ui.html>.

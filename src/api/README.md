# `src/api/` — Backend API Layer

This folder is the **single point of contact** between the React frontend and the BankCore360 backend (a Spring Cloud microservices stack reached through the API Gateway). Every HTTP call the UI makes flows through this layer.

Nothing in `pages/` or `components/` talks to `axios` or `fetch` directly — they import a `*Service` object from here and call a named method. This gives the app one place to configure auth, base URLs, error handling, and response unwrapping.

---

## Folder layout

```
src/api/
├── client.js              # shared axios instance (auth, interceptors)
├── authService.js         # login + staff registration
├── customerService.js     # customer CRUD, KYC, soft-delete
├── accountService.js      # bank accounts + account-open requests
├── branchService.js       # branches
├── transactionService.js  # transfers, deposits, history
├── loanService.js         # loan apply / review / decision / collateral
└── notificationService.js # in-app notifications
```

---

## `client.js` — the shared axios instance

The foundation that every other file in this folder builds on. It is responsible for four things:

1. **Base configuration.** Creates one `axios` instance with `baseURL: '/'` (Vite dev-proxy / gateway forwards to the right microservice), a 15s timeout, and JSON content-type.
2. **Auth injection (request interceptor).** Reads the JWT from `localStorage.bc360_token` on every request and attaches it as `Authorization: Bearer <token>`. The token is written by [`AuthContext`](../context/AuthContext.jsx) on login.
3. **Response envelope unwrapping (response interceptor).** The backend wraps every success payload as `{ success, message, data, timestamp }`. The interceptor replaces `res.data` with the inner `data` so callers can write `r.data` and get the real payload — no need to reach into `r.data.data`.
4. **Auth recovery on 401.** Some services return `401` instead of `403` when a role is missing. To avoid kicking a logged-in user out for a permission error, the interceptor only force-logs-out (clears localStorage, redirects to `/login`) when the JWT is **actually missing or expired** (decoded `exp` < `Date.now()`). Otherwise the 401 is bubbled up so the page can show a permission message.

Everything else in this folder does `import client from './client'` and gets all four behaviors for free.

---

## Service files

Each `*Service.js` is a tiny module that exports a single object whose methods map 1:1 to backend endpoints. They are intentionally thin — just URL, HTTP verb, and `.then(r => r.data)` — so the call site reads like a function call rather than HTTP plumbing.

### [`authService.js`](authService.js)
| Method | Endpoint | Used by |
| --- | --- | --- |
| `login(email, password)` | `POST /auth/login` | [LoginPage.jsx:4](../pages/LoginPage.jsx#L4) |
| `registerStaff(data)` | `POST /auth/register` | [RegisterStaffPage.jsx:3](../pages/RegisterStaffPage.jsx#L3) |

Customer self-registration lives in `customerService.register` (it creates a `User` + `Customer` row together), so this file is just staff/admin auth.

### [`customerService.js`](customerService.js)
Customer onboarding, KYC workflow, soft-delete and restore.

Key methods: `register`, `getAll`, `getById`, `getByUserId`, `getByKycStatus`, `updateKyc(id, kycStatus, rejectionReason)`, `softDelete`, `restore`, `getDeleted`.

Consumed by: [RegisterPage](../pages/RegisterPage.jsx), [CustomerListPage](../pages/CustomerListPage.jsx), [CustomerDetailPage](../pages/CustomerDetailPage.jsx), [KYCStatusPage](../pages/KYCStatusPage.jsx), [DeletedCustomersPage](../pages/DeletedCustomersPage.jsx), [DashboardPage](../pages/DashboardPage.jsx), [NotificationBell](../components/NotificationBell.jsx), and the root [App.jsx](../App.jsx) (for the post-login customer-record bootstrap).

### [`accountService.js`](accountService.js)
Two related concerns in one file:

* **Bank accounts** — `getAll`, `getMe`, `getById`, `getByNumber`, `lookupByNumber` (used in transfer flows to verify a payee), `getByCustomer`, `create`, `updateStatus(id, status)`.
* **Account-opening requests** — `submitRequest`, `getMyRequests`, `cancelRequest`, `getPendingRequests(branchId)`, `getAllBranchRequests(branchId)`, `fulfilRequest`, `rejectRequest(requestId, reason)`.

Consumed by: [AccountListPage](../pages/AccountListPage.jsx), [AccountDetailPage](../pages/AccountDetailPage.jsx), [MyAccountsPage](../pages/MyAccountsPage.jsx), [CreateAccountPage](../pages/CreateAccountPage.jsx), [AccountRequestsPage](../pages/AccountRequestsPage.jsx), [MyAccountRequestsPage](../pages/MyAccountRequestsPage.jsx), [NewTransactionPage](../pages/NewTransactionPage.jsx), [MyTransactionsPage](../pages/MyTransactionsPage.jsx), [CustomerDetailPage](../pages/CustomerDetailPage.jsx), [LoanApplicationPage](../pages/LoanApplicationPage.jsx), [DashboardPage](../pages/DashboardPage.jsx).

### [`branchService.js`](branchService.js)
Branch CRUD: `getAll`, `getActive`, `getById`, `create`, `update`, `deactivate`.

`getActive()` is the dropdown source for any customer-facing form (registration, account opening); `getAll()` is the admin/branch-manager view that includes deactivated branches.

Consumed by: [BranchListPage](../pages/BranchListPage.jsx), [BranchDetailPage](../pages/BranchDetailPage.jsx), [RegisterPage](../pages/RegisterPage.jsx), [RegisterStaffPage](../pages/RegisterStaffPage.jsx), [MyAccountRequestsPage](../pages/MyAccountRequestsPage.jsx), [CreateAccountPage](../pages/CreateAccountPage.jsx).

### [`transactionService.js`](transactionService.js)
The fattest service file because the backend exposes different views per role:

* **Write** — `create(data)` (TRANSFER / SELF_TRANSFER) and `deposit(data)` (staff cash deposit).
* **Customer "my" views** (token-based, no `accountId` in the path) — `getMyHistory`, `getMyIncoming`, `getMyOutgoing`, `getMyHistoryByDateRange`, `getMyHistoryByType`.
* **Staff lookups** — `getByAccount(accountId)`, `getByReference(referenceNumber)`.
* **Branch manager** — `getByBranch`, `getByBranchIncoming`, `getByBranchOutgoing`, `getByBranchDateRange`.
* **Admin / Compliance** — `getAll`, `getAllByDateRange`.

Consumed by: [TransactionListPage](../pages/TransactionListPage.jsx), [TransactionDetailPage](../pages/TransactionDetailPage.jsx), [MyTransactionsPage](../pages/MyTransactionsPage.jsx), [NewTransactionPage](../pages/NewTransactionPage.jsx), [AccountDetailPage](../pages/AccountDetailPage.jsx), [DashboardPage](../pages/DashboardPage.jsx).

### [`loanService.js`](loanService.js)
Spans three role groupings, reflected in the URL prefixes:

* **Customer (`/loans/...`)** — `apply`, `getMy`, `getById`, `getMyLoanAudit`.
* **Admin / staff (`/admin/loans/...`)** — `getAll(status)`, `getAudit(loanId)`, `getCollateral(loanId)` (includes the `collateralThreshold` field).
* **CSR (`/csr/loans/...`)** — `getCollateralForCsr` (threshold stripped), `addCollateral`, `verifyCollateral`, `rejectCollateral(loanId, reason)`.
* **Loan Officer (`/officer/loans/...`)** — `getReviewQueue`, `submitDecision(loanId, data)`.

Consumed by: [LoanApplicationPage](../pages/LoanApplicationPage.jsx), [MyLoansPage](../pages/MyLoansPage.jsx), [MyLoanDetailPage](../pages/MyLoanDetailPage.jsx), [AdminLoanListPage](../pages/AdminLoanListPage.jsx), [ReviewQueuePage](../pages/ReviewQueuePage.jsx), [LoanDecisionPage](../pages/LoanDecisionPage.jsx), [LoanAuditPage](../pages/LoanAuditPage.jsx), [CollateralPage](../pages/CollateralPage.jsx), [CustomerDetailPage](../pages/CustomerDetailPage.jsx), [DashboardPage](../pages/DashboardPage.jsx).

### [`notificationService.js`](notificationService.js)
In-app notifications for the customer bell icon: `getByCustomer(customerId)`, `getUnreadCount(customerId)` (unwraps to a number — note the extra `.count` projection), `markRead(id)`, `markAllRead(customerId)`.

Consumed by: [NotificationBell.jsx](../components/NotificationBell.jsx).

---

## Why this layer exists

Without `src/api/`, every page would have its own axios import, its own way of attaching the JWT, its own response-envelope handling, and its own 401 recovery logic. The layer gives the app:

* **One place to change the base URL** (e.g. swap the dev-proxy for a deployed gateway).
* **One place to handle auth** — token attachment, expiry detection, force-logout.
* **One place to unwrap the `ApiResponse` envelope** so pages can deal in plain data.
* **A typed-ish surface area** — pages call `accountService.getMe()` instead of remembering `GET /accounts/me`. Endpoint renames become a one-line change here.
* **A grep target** — every backend call is reachable by searching for `Service.` usage, making refactors and security reviews tractable.

---

## How a page consumes a service

The pattern across all pages is identical:

```jsx
import { useEffect, useState } from 'react';
import { accountService } from '../api/accountService';

export default function MyAccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [error, setError]       = useState(null);

  useEffect(() => {
    accountService.getMe()
      .then(setAccounts)
      .catch((e) => setError(e.response?.data?.message || e.message));
  }, []);

  // ...render
}
```

Notes:
* No `axios` import in the page — the service does it.
* No `Bearer` header in the page — `client.js` does it.
* No `res.data.data` — `client.js`'s response interceptor already unwrapped it.
* On error, `e.response.data.message` is the backend's `ApiResponse.message` (the envelope is left intact for errors).

---

## Adding a new endpoint

1. **Pick the right service file** (group by backend microservice / resource).
2. **Add a method** that takes only the inputs the call site cares about, calls `client`, and returns `r.data`:
   ```js
   doSomething: (id, payload) =>
     client.post(`/things/${id}/do`, payload).then((r) => r.data),
   ```
3. **Do not** add try/catch here — let errors propagate so the page can render them. The only cross-cutting error handling lives in `client.js` (token expiry).
4. If you find yourself needing a brand-new resource family (e.g. cards, statements), create a new `cardService.js` next to the others rather than overloading an existing file.

---

## Related

* [`../context/AuthContext.jsx`](../context/AuthContext.jsx) — owns the `bc360_token` / `bc360_user` localStorage keys that `client.js` reads.
* [`../mockApi/mockApi.js`](../mockApi/mockApi.js) — legacy mock layer kept for reference; the live UI no longer routes through it.

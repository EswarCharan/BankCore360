import { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQueryClient, useQuery } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './components/Toast';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import { customerService } from './api/customerService';

import LoginPage       from './pages/LoginPage';
import RegisterPage    from './pages/RegisterPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import NotFoundPage    from './pages/NotFoundPage';
import AccountSuspendedPage from './pages/AccountSuspendedPage';
import DashboardPage   from './pages/DashboardPage';
import CustomerListPage from './pages/CustomerListPage';
import KYCStatusPage   from './pages/KYCStatusPage';
import DeletedCustomersPage from './pages/DeletedCustomersPage';
import CustomerDetailPage from './pages/CustomerDetailPage';
import AccountListPage from './pages/AccountListPage';
import CreateAccountPage from './pages/CreateAccountPage';
import AccountDetailPage from './pages/AccountDetailPage';
import MyAccountsPage  from './pages/MyAccountsPage';
import AccountRequestsPage from './pages/AccountRequestsPage';
import MyAccountRequestsPage from './pages/MyAccountRequestsPage';
import BranchListPage  from './pages/BranchListPage';
import BranchDetailPage from './pages/BranchDetailPage';
import TransactionListPage from './pages/TransactionListPage';
import TransactionDetailPage from './pages/TransactionDetailPage';
import MyTransactionsPage from './pages/MyTransactionsPage';
import NewTransactionPage from './pages/NewTransactionPage';
import AdminLoanListPage from './pages/AdminLoanListPage';
import LoanAuditPage   from './pages/LoanAuditPage';
import RegisterStaffPage from './pages/RegisterStaffPage';
import CollateralPage  from './pages/CollateralPage';
import ReviewQueuePage from './pages/ReviewQueuePage';
import LoanDecisionPage from './pages/LoanDecisionPage';
import LoanApplicationPage from './pages/LoanApplicationPage';
import MyLoansPage     from './pages/MyLoansPage';
import MyLoanDetailPage from './pages/MyLoanDetailPage';

const qc = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30000 } },
});

const ALL_STAFF = ['ADMIN','BRANCH_MANAGER','CSR','LOAN_MANAGER','COMPLIANCE_OFFICER'];
const ALL_ROLES = [...ALL_STAFF, 'CUSTOMER'];


// ui layout
//App layout generally wraps with navbar,sidebar,content area
function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="app-layout">
      <Navbar user={user} onLogout={logout} onMenuToggle={() => setSidebarOpen((o) => !o)} />
      <Sidebar user={user} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="page-shell">
        <div className="page-content">{children}</div>
      </div>
    </div>
  );
}

//Protects the routes and checks whether the use is allowed to this route or not
function Guard({ roles, children }) {
  return (
    <ProtectedRoute allowedRoles={roles}>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

function CustomerStatusCheck({ children }) {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  // Fetch the logged-in customer's profile. Used for both:
  //   1) 404 → soft-deleted, redirect to /suspended
  //   2) take the customer's fullName and replace the JWT-derived `email`
  //      fallback so the navbar greets them by name, not by email.
  const { data: customer, error } = useQuery({
    queryKey: ['customer-status-check', user?.id],
    queryFn: () => customerService.getByUserId(user.id),
    enabled: user?.role === 'CUSTOMER',
    retry: false,
    staleTime: 60000,
  });

  useEffect(() => {
    if (error?.response?.status === 404) {
      navigate('/suspended', { replace: true });
    }
  }, [error, navigate]);

  // When the profile comes back, lift the customer's fullName into the auth
  // user object. The JWT doesn't carry it, so the navbar would otherwise show
  // the email as a fallback.
  useEffect(() => {
    if (customer?.fullName && user && user.name !== customer.fullName) {
      updateUser({ name: customer.fullName });
    }
  }, [customer, user, updateUser]);

  return children;
}

function AppRoutes() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef(user?.id);

  //clears the old api data when logs out 
  useEffect(() => {
    if (prevUserIdRef.current !== user?.id) {
      queryClient.clear();
      prevUserIdRef.current = user?.id;
    }
  }, [user?.id, queryClient]);
  return (
    <Routes>
      <Route path="/login"      element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/register"   element={<RegisterPage />} />
      <Route path="/403"        element={<UnauthorizedPage />} />
      <Route path="/404"        element={<NotFoundPage />} />
      <Route path="/suspended"  element={<AccountSuspendedPage />} />
      <Route path="/"           element={<Navigate to="/dashboard" replace />} />

      <Route path="/dashboard" element={<Guard roles={ALL_ROLES}><CustomerStatusCheck><DashboardPage /></CustomerStatusCheck></Guard>} />

      <Route path="/customers"            element={<Guard roles={['ADMIN','BRANCH_MANAGER','CSR','COMPLIANCE_OFFICER']}><CustomerListPage /></Guard>} />
      <Route path="/customers/kyc-status" element={<Guard roles={['ADMIN','BRANCH_MANAGER','CSR','COMPLIANCE_OFFICER']}><KYCStatusPage /></Guard>} />
      <Route path="/customers/deleted"    element={<Guard roles={['ADMIN']}><DeletedCustomersPage /></Guard>} />
      <Route path="/customers/:id"        element={<Guard roles={['ADMIN','BRANCH_MANAGER','CSR','COMPLIANCE_OFFICER']}><CustomerDetailPage /></Guard>} />

      <Route path="/accounts"        element={<Guard roles={['ADMIN','BRANCH_MANAGER','CSR']}><AccountListPage /></Guard>} />
      <Route path="/accounts/me"     element={<Guard roles={['CUSTOMER']}><CustomerStatusCheck><MyAccountsPage /></CustomerStatusCheck></Guard>} />
      <Route path="/accounts/create" element={<Guard roles={['ADMIN','BRANCH_MANAGER','CSR']}><CreateAccountPage /></Guard>} />
      <Route path="/accounts/:id"    element={<Guard roles={ALL_ROLES}><AccountDetailPage /></Guard>} />

      <Route path="/account-requests"    element={<Guard roles={['ADMIN','BRANCH_MANAGER','CSR']}><AccountRequestsPage /></Guard>} />
      <Route path="/account-requests/my" element={<Guard roles={['CUSTOMER']}><MyAccountRequestsPage /></Guard>} />

      <Route path="/branches"    element={<Guard roles={['ADMIN']}><BranchListPage /></Guard>} />
      <Route path="/branches/:id" element={<Guard roles={['ADMIN']}><BranchDetailPage /></Guard>} />

      <Route path="/transactions"     element={<Guard roles={['ADMIN','BRANCH_MANAGER','CSR','COMPLIANCE_OFFICER']}><TransactionListPage /></Guard>} />
      <Route path="/transactions/me"  element={<Guard roles={['CUSTOMER']}><MyTransactionsPage /></Guard>} />
      <Route path="/transactions/new" element={<Guard roles={['CUSTOMER']}><NewTransactionPage /></Guard>} />
      <Route path="/transactions/:ref" element={<Guard roles={['ADMIN','BRANCH_MANAGER','CSR']}><TransactionDetailPage /></Guard>} />

      <Route path="/admin/loans"              element={<Guard roles={['ADMIN','BRANCH_MANAGER','LOAN_MANAGER','COMPLIANCE_OFFICER','CSR']}><AdminLoanListPage /></Guard>} />
      <Route path="/admin/loans/:loanId/audit" element={<Guard roles={['ADMIN','BRANCH_MANAGER','LOAN_MANAGER','COMPLIANCE_OFFICER','CSR']}><LoanAuditPage /></Guard>} />
      <Route path="/admin/register-user"      element={<Guard roles={['ADMIN']}><RegisterStaffPage /></Guard>} />

      <Route path="/csr/loans/:loanId/collateral" element={<Guard roles={['CSR','ADMIN']}><CollateralPage /></Guard>} />

      <Route path="/officer/loans/review-queue"   element={<Guard roles={['LOAN_MANAGER','ADMIN']}><ReviewQueuePage /></Guard>} />
      <Route path="/officer/loans/:loanId/decision" element={<Guard roles={['LOAN_MANAGER','ADMIN']}><LoanDecisionPage /></Guard>} />

      <Route path="/loans/apply"         element={<Guard roles={['CUSTOMER']}><LoanApplicationPage /></Guard>} />
      <Route path="/loans/my"            element={<Guard roles={['CUSTOMER']}><MyLoansPage /></Guard>} />
      <Route path="/loans/my/:loanId"    element={<Guard roles={['CUSTOMER']}><MyLoanDetailPage /></Guard>} />

      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <BrowserRouter>
          <AuthProvider>
            <ToastProvider>
              <AppRoutes />
            </ToastProvider>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

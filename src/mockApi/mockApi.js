// ─── Helpers ───────────────────────────────────────────────────────────────
const delay = (ms = 500) => new Promise(r => setTimeout(r, ms + Math.random() * 300));

let _customers = [
  { id: 'C001', name: 'James Mitchell', email: 'james.mitchell@email.com', phone: '5551234567', address: '142 Oakwood Drive, Boston, MA', idType: 'Passport', idNumber: 'P8821345', kycStatus: 'Verified', createdAt: '2025-11-15T09:30:00Z', deleted: false },
  { id: 'C002', name: 'Sophia Rodriguez', email: 'sophia.rodriguez@email.com', phone: '5552345678', address: '78 Elm Street, Austin, TX', idType: 'Driver\'s License', idNumber: 'DL9932847', kycStatus: 'Pending', createdAt: '2025-12-02T11:00:00Z', deleted: false },
  { id: 'C003', name: 'Liam Johnson', email: 'liam.johnson@email.com', phone: '5553456789', address: '33 Pine Ave, Denver, CO', idType: 'National ID', idNumber: 'NID4412899', kycStatus: 'Verified', createdAt: '2025-12-10T14:20:00Z', deleted: false },
  { id: 'C004', name: 'Olivia Thompson', email: 'olivia.thompson@email.com', phone: '5554567890', address: '210 Maple Lane, Chicago, IL', idType: 'Aadhaar', idNumber: 'AH7721098', kycStatus: 'Rejected', createdAt: '2026-01-05T08:45:00Z', deleted: false },
  { id: 'C005', name: 'Noah Williams', email: 'noah.williams@email.com', phone: '5555678901', address: '56 Cedar Blvd, Seattle, WA', idType: 'Passport', idNumber: 'P9934521', kycStatus: 'Verified', createdAt: '2026-01-14T10:15:00Z', deleted: false },
  { id: 'C006', name: 'Emma Davis', email: 'emma.davis@email.com', phone: '5556789012', address: '19 Birch Road, Miami, FL', idType: 'Driver\'s License', idNumber: 'DL2234876', kycStatus: 'Pending', createdAt: '2026-01-22T13:00:00Z', deleted: false },
  { id: 'C007', name: 'William Brown', email: 'william.brown@email.com', phone: '5557890123', address: '88 Walnut Street, Nashville, TN', idType: 'National ID', idNumber: 'NID8876321', kycStatus: 'Verified', createdAt: '2026-02-03T09:00:00Z', deleted: false },
  { id: 'C008', name: 'Ava Martinez', email: 'ava.martinez@email.com', phone: '5558901234', address: '145 Spruce Ct, Phoenix, AZ', idType: 'Passport', idNumber: 'P2231874', kycStatus: 'Pending', createdAt: '2026-02-14T11:30:00Z', deleted: false },
  { id: 'C009', name: 'James Wilson', email: 'james.wilson@email.com', phone: '5559012345', address: '67 Oak Street, Portland, OR', idType: 'Aadhaar', idNumber: 'AH5543219', kycStatus: 'Verified', createdAt: '2026-02-28T15:00:00Z', deleted: false },
  { id: 'C010', name: 'Isabella Anderson', email: 'isabella.anderson@email.com', phone: '5550123456', address: '234 Pine Street, Atlanta, GA', idType: 'Driver\'s License', idNumber: 'DL7765432', kycStatus: 'Rejected', createdAt: '2026-03-05T10:00:00Z', deleted: false },
  { id: 'C011', name: 'Ethan Taylor', email: 'ethan.taylor@email.com', phone: '5551239876', address: '321 Elm Ave, Dallas, TX', idType: 'National ID', idNumber: 'NID3321987', kycStatus: 'Pending', createdAt: '2026-03-15T12:00:00Z', deleted: false },
  { id: 'C012', name: 'Mia Garcia', email: 'mia.garcia@email.com', phone: '5552348765', address: '112 Maple Drive, San Diego, CA', idType: 'Passport', idNumber: 'P6612389', kycStatus: 'Verified', createdAt: '2026-03-25T14:30:00Z', deleted: false },
  { id: 'C013', name: 'Alexander Lee', email: 'alexander.lee@email.com', phone: '5553457654', address: '456 Cedar Lane, Las Vegas, NV', idType: 'Aadhaar', idNumber: 'AH8834512', kycStatus: 'Verified', createdAt: '2026-04-01T09:15:00Z', deleted: false },
  { id: 'C014', name: 'Charlotte Harris', email: 'charlotte.harris@email.com', phone: '5554566543', address: '789 Birch Blvd, Minneapolis, MN', idType: 'Driver\'s License', idNumber: 'DL4456723', kycStatus: 'Pending', createdAt: '2026-04-10T08:00:00Z', deleted: true, deletedAt: '2026-04-20T10:00:00Z' },
  { id: 'C015', name: 'Benjamin Clark', email: 'benjamin.clark@email.com', phone: '5555675432', address: '23 Walnut Ave, Richmond, VA', idType: 'National ID', idNumber: 'NID9987654', kycStatus: 'Rejected', createdAt: '2026-04-15T11:45:00Z', deleted: true, deletedAt: '2026-04-28T14:00:00Z' },
];

let _accounts = [
  { id: 'A001', accountNumber: '1000234567', customerId: 'C001', customerName: 'James Mitchell', type: 'Savings', balance: 12450.75, status: 'Active', createdAt: '2025-11-20T10:00:00Z', interestRate: 2.5, branch: 'Boston Main' },
  { id: 'A002', accountNumber: '1000345678', customerId: 'C001', customerName: 'James Mitchell', type: 'Checking', balance: 3280.00, status: 'Active', createdAt: '2025-11-20T10:05:00Z', interestRate: 0.5, branch: 'Boston Main' },
  { id: 'A003', accountNumber: '1000456789', customerId: 'C002', customerName: 'Sophia Rodriguez', type: 'Savings', balance: 8920.50, status: 'Active', createdAt: '2025-12-05T09:00:00Z', interestRate: 2.5, branch: 'Austin Central' },
  { id: 'A004', accountNumber: '1000567890', customerId: 'C003', customerName: 'Liam Johnson', type: 'Current', balance: 45600.00, status: 'Active', createdAt: '2025-12-12T11:00:00Z', interestRate: 0.25, branch: 'Denver West' },
  { id: 'A005', accountNumber: '1000678901', customerId: 'C004', customerName: 'Olivia Thompson', type: 'Savings', balance: 2100.30, status: 'Frozen', createdAt: '2026-01-08T14:00:00Z', interestRate: 2.5, branch: 'Chicago Loop' },
  { id: 'A006', accountNumber: '1000789012', customerId: 'C005', customerName: 'Noah Williams', type: 'Checking', balance: 9870.00, status: 'Active', createdAt: '2026-01-17T10:30:00Z', interestRate: 0.5, branch: 'Seattle North' },
  { id: 'A007', accountNumber: '1000890123', customerId: 'C006', customerName: 'Emma Davis', type: 'Savings', balance: 5640.80, status: 'Active', createdAt: '2026-01-25T12:00:00Z', interestRate: 2.5, branch: 'Miami Beach' },
  { id: 'A008', accountNumber: '1000901234', customerId: 'C007', customerName: 'William Brown', type: 'Current', balance: 78200.00, status: 'Active', createdAt: '2026-02-05T09:30:00Z', interestRate: 0.25, branch: 'Nashville Downtown' },
  { id: 'A009', accountNumber: '1001012345', customerId: 'C008', customerName: 'Ava Martinez', type: 'Savings', balance: 3450.20, status: 'Active', createdAt: '2026-02-16T11:00:00Z', interestRate: 2.5, branch: 'Phoenix East' },
  { id: 'A010', accountNumber: '1001123456', customerId: 'C009', customerName: 'James Wilson', type: 'Checking', balance: 14780.60, status: 'Active', createdAt: '2026-03-01T14:00:00Z', interestRate: 0.5, branch: 'Portland West' },
  { id: 'A011', accountNumber: '1001234567', customerId: 'C010', customerName: 'Isabella Anderson', type: 'Savings', balance: 890.00, status: 'Closed', createdAt: '2026-03-08T10:00:00Z', interestRate: 2.5, branch: 'Atlanta Central' },
  { id: 'A012', accountNumber: '1001345678', customerId: 'C011', customerName: 'Ethan Taylor', type: 'Checking', balance: 6720.50, status: 'Active', createdAt: '2026-03-18T11:30:00Z', interestRate: 0.5, branch: 'Dallas Uptown' },
  { id: 'A013', accountNumber: '1001456789', customerId: 'C012', customerName: 'Mia Garcia', type: 'Current', balance: 23400.00, status: 'Active', createdAt: '2026-03-27T09:00:00Z', interestRate: 0.25, branch: 'San Diego Bay' },
  { id: 'A014', accountNumber: '1001567890', customerId: 'C013', customerName: 'Alexander Lee', type: 'Savings', balance: 18900.75, status: 'Active', createdAt: '2026-04-03T14:00:00Z', interestRate: 2.5, branch: 'Las Vegas Strip' },
  { id: 'A015', accountNumber: '1001678901', customerId: 'C013', customerName: 'Alexander Lee', type: 'Checking', balance: 5200.00, status: 'Active', createdAt: '2026-04-03T14:10:00Z', interestRate: 0.5, branch: 'Las Vegas Strip' },
  { id: 'A016', accountNumber: '1001789012', customerId: 'DEMO', customerName: 'Alex Demo', type: 'Savings', balance: 52340.00, status: 'Active', createdAt: '2025-10-01T09:00:00Z', interestRate: 2.5, branch: 'Boston Main' },
  { id: 'A017', accountNumber: '1001890123', customerId: 'DEMO', customerName: 'Alex Demo', type: 'Checking', balance: 8750.25, status: 'Active', createdAt: '2025-10-01T09:10:00Z', interestRate: 0.5, branch: 'Boston Main' },
  { id: 'A018', accountNumber: '1001901234', customerId: 'DEMO', customerName: 'Alex Demo', type: 'Current', balance: 120500.00, status: 'Active', createdAt: '2025-10-01T09:20:00Z', interestRate: 0.25, branch: 'Boston Main' },
  { id: 'A019', accountNumber: '1002012345', customerId: 'C003', customerName: 'Liam Johnson', type: 'Savings', balance: 7830.40, status: 'Frozen', createdAt: '2026-01-20T10:00:00Z', interestRate: 2.5, branch: 'Denver West' },
  { id: 'A020', accountNumber: '1002123456', customerId: 'C007', customerName: 'William Brown', type: 'Savings', balance: 34500.00, status: 'Active', createdAt: '2026-02-10T13:00:00Z', interestRate: 2.5, branch: 'Nashville Downtown' },
];

let _transactions = [
  { id: 'T001', ref: 'TXN20251120A1B2', date: '2025-11-20T10:30:00Z', type: 'Deposit', amount: 5000.00, fromAccount: null, toAccount: '1000234567', status: 'Completed', description: 'Initial deposit', customerId: 'C001', balanceAfter: 5000.00 },
  { id: 'T002', ref: 'TXN20251121C3D4', date: '2025-11-21T14:00:00Z', type: 'Deposit', amount: 7450.75, fromAccount: null, toAccount: '1000234567', status: 'Completed', description: 'Salary credit', customerId: 'C001', balanceAfter: 12450.75 },
  { id: 'T003', ref: 'TXN20251205E5F6', date: '2025-12-05T09:30:00Z', type: 'Deposit', amount: 8920.50, fromAccount: null, toAccount: '1000456789', status: 'Completed', description: 'Initial deposit', customerId: 'C002', balanceAfter: 8920.50 },
  { id: 'T004', ref: 'TXN20260101G7H8', date: '2026-01-01T11:00:00Z', type: 'Transfer', amount: 1200.00, fromAccount: '1000234567', toAccount: '1000345678', status: 'Completed', description: 'Internal transfer', customerId: 'C001', balanceAfter: 11250.75 },
  { id: 'T005', ref: 'TXN20260115I9J0', date: '2026-01-15T09:00:00Z', type: 'Withdrawal', amount: 500.00, fromAccount: '1000345678', toAccount: null, status: 'Completed', description: 'ATM withdrawal', customerId: 'C001', balanceAfter: 3280.00 },
  { id: 'T006', ref: 'TXN20260120K1L2', date: '2026-01-20T13:00:00Z', type: 'Deposit', amount: 15000.00, fromAccount: null, toAccount: '1000567890', status: 'Completed', description: 'Business income', customerId: 'C003', balanceAfter: 45600.00 },
  { id: 'T007', ref: 'TXN20260201M3N4', date: '2026-02-01T10:00:00Z', type: 'Transfer', amount: 3000.00, fromAccount: '1000456789', toAccount: '1000234567', status: 'Completed', description: 'Loan repayment', customerId: 'C002', balanceAfter: 5920.50 },
  { id: 'T008', ref: 'TXN20260210O5P6', date: '2026-02-10T14:30:00Z', type: 'Deposit', amount: 9870.00, fromAccount: null, toAccount: '1000789012', status: 'Completed', description: 'Initial deposit', customerId: 'C005', balanceAfter: 9870.00 },
  { id: 'T009', ref: 'TXN20260215Q7R8', date: '2026-02-15T09:45:00Z', type: 'Deposit', amount: 5640.80, fromAccount: null, toAccount: '1000890123', status: 'Completed', description: 'Savings transfer', customerId: 'C006', balanceAfter: 5640.80 },
  { id: 'T010', ref: 'TXN20260220S9T0', date: '2026-02-20T11:00:00Z', type: 'Transfer', amount: 2500.00, fromAccount: '1001789012', toAccount: '1000234567', status: 'Completed', description: 'Rent payment', customerId: 'DEMO', balanceAfter: 49840.00 },
  { id: 'T011', ref: 'TXN20260301U1V2', date: '2026-03-01T10:00:00Z', type: 'Deposit', amount: 14780.60, fromAccount: null, toAccount: '1001123456', status: 'Completed', description: 'Initial deposit', customerId: 'C009', balanceAfter: 14780.60 },
  { id: 'T012', ref: 'TXN20260305W3X4', date: '2026-03-05T13:00:00Z', type: 'Withdrawal', amount: 2000.00, fromAccount: '1000901234', toAccount: null, status: 'Completed', description: 'Cash withdrawal', customerId: 'C007', balanceAfter: 76200.00 },
  { id: 'T013', ref: 'TXN20260310Y5Z6', date: '2026-03-10T09:00:00Z', type: 'Transfer', amount: 5000.00, fromAccount: '1001789012', toAccount: '1001890123', status: 'Completed', description: 'Monthly savings', customerId: 'DEMO', balanceAfter: 44840.00 },
  { id: 'T014', ref: 'TXN20260315A2B3', date: '2026-03-15T14:00:00Z', type: 'Deposit', amount: 6720.50, fromAccount: null, toAccount: '1001345678', status: 'Completed', description: 'Payroll credit', customerId: 'C011', balanceAfter: 6720.50 },
  { id: 'T015', ref: 'TXN20260320C4D5', date: '2026-03-20T10:30:00Z', type: 'Deposit', amount: 23400.00, fromAccount: null, toAccount: '1001456789', status: 'Completed', description: 'Business revenue', customerId: 'C012', balanceAfter: 23400.00 },
  { id: 'T016', ref: 'TXN20260401E6F7', date: '2026-04-01T11:00:00Z', type: 'Deposit', amount: 18900.75, fromAccount: null, toAccount: '1001567890', status: 'Completed', description: 'Savings deposit', customerId: 'C013', balanceAfter: 18900.75 },
  { id: 'T017', ref: 'TXN20260405G8H9', date: '2026-04-05T09:00:00Z', type: 'Transfer', amount: 1500.00, fromAccount: '1001789012', toAccount: '1000234567', status: 'Completed', description: 'Bill payment', customerId: 'DEMO', balanceAfter: 43340.00 },
  { id: 'T018', ref: 'TXN20260410I0J1', date: '2026-04-10T14:00:00Z', type: 'Withdrawal', amount: 800.00, fromAccount: '1001890123', toAccount: null, status: 'Completed', description: 'ATM withdrawal', customerId: 'DEMO', balanceAfter: 7950.25 },
  { id: 'T019', ref: 'TXN20260415K2L3', date: '2026-04-15T10:00:00Z', type: 'Deposit', amount: 3200.00, fromAccount: null, toAccount: '1001789012', status: 'Completed', description: 'Interest credit', customerId: 'DEMO', balanceAfter: 46540.00 },
  { id: 'T020', ref: 'TXN20260420M4N5', date: '2026-04-20T12:00:00Z', type: 'Transfer', amount: 7000.00, fromAccount: '1001901234', toAccount: '1001789012', status: 'Completed', description: 'Fund transfer', customerId: 'DEMO', balanceAfter: 113500.00 },
  { id: 'T021', ref: 'TXN20260425O6P7', date: '2026-04-25T09:30:00Z', type: 'Deposit', amount: 5200.00, fromAccount: null, toAccount: '1001678901', status: 'Completed', description: 'Payroll', customerId: 'C013', balanceAfter: 5200.00 },
  { id: 'T022', ref: 'TXN20260428Q8R9', date: '2026-04-28T14:00:00Z', type: 'Withdrawal', amount: 3000.00, fromAccount: '1001456789', toAccount: null, status: 'Completed', description: 'Vendor payment', customerId: 'C012', balanceAfter: 20400.00 },
  { id: 'T023', ref: 'TXN20260501S0T1', date: '2026-05-01T10:00:00Z', type: 'Deposit', amount: 4500.00, fromAccount: null, toAccount: '1001789012', status: 'Completed', description: 'Salary deposit', customerId: 'DEMO', balanceAfter: 51040.00 },
  { id: 'T024', ref: 'TXN20260503U2V3', date: '2026-05-03T11:00:00Z', type: 'Transfer', amount: 1300.00, fromAccount: '1001789012', toAccount: '1001890123', status: 'Completed', description: 'Monthly transfer', customerId: 'DEMO', balanceAfter: 49740.00 },
  { id: 'T025', ref: 'TXN20260505W4X5', date: '2026-05-05T09:00:00Z', type: 'Withdrawal', amount: 400.00, fromAccount: '1001890123', toAccount: null, status: 'Completed', description: 'ATM withdrawal', customerId: 'DEMO', balanceAfter: 9250.25 },
  { id: 'T026', ref: 'TXN20260506Y6Z7', date: '2026-05-06T14:00:00Z', type: 'Deposit', amount: 2800.00, fromAccount: null, toAccount: '1000234567', status: 'Completed', description: 'Freelance income', customerId: 'C001', balanceAfter: 15250.75 },
  { id: 'T027', ref: 'TXN20260507A8B9', date: '2026-05-07T10:30:00Z', type: 'Transfer', amount: 950.00, fromAccount: '1000345678', toAccount: '1000456789', status: 'Completed', description: 'Shared expense', customerId: 'C001', balanceAfter: 2330.00 },
  { id: 'T028', ref: 'TXN20260508C0D1', date: '2026-05-08T13:00:00Z', type: 'Deposit', amount: 12000.00, fromAccount: null, toAccount: '1001789012', status: 'Completed', description: 'Bonus credit', customerId: 'DEMO', balanceAfter: 61740.00 },
  { id: 'T029', ref: 'TXN20260509E2F3', date: '2026-05-09T09:00:00Z', type: 'Transfer', amount: 9000.00, fromAccount: '1001789012', toAccount: '1001901234', status: 'Completed', description: 'Investment transfer', customerId: 'DEMO', balanceAfter: 52740.00 },
  { id: 'T030', ref: 'TXN20260510G4H5', date: '2026-05-10T11:00:00Z', type: 'Deposit', amount: 1800.00, fromAccount: null, toAccount: '1001890123', status: 'Completed', description: 'Reimbursement', customerId: 'DEMO', balanceAfter: 10650.25 },
  { id: 'T031', ref: 'TXN20260510I6J7', date: '2026-05-10T14:00:00Z', type: 'Withdrawal', amount: 1900.00, fromAccount: '1001789012', toAccount: null, status: 'Completed', description: 'Shopping', customerId: 'DEMO', balanceAfter: 50840.00 },
  { id: 'T032', ref: 'TXN20260511K8L9', date: '2026-05-11T09:30:00Z', type: 'Deposit', amount: 3100.00, fromAccount: null, toAccount: '1001789012', status: 'Completed', description: 'Invoice payment received', customerId: 'DEMO', balanceAfter: 53940.00 },
  { id: 'T033', ref: 'TXN20260204M0N1', date: '2026-02-04T10:00:00Z', type: 'Deposit', amount: 78200.00, fromAccount: null, toAccount: '1000901234', status: 'Completed', description: 'Initial deposit', customerId: 'C007', balanceAfter: 78200.00 },
  { id: 'T034', ref: 'TXN20260301O2P3', date: '2026-03-01T09:00:00Z', type: 'Transfer', amount: 5000.00, fromAccount: '1000901234', toAccount: '1001234567', status: 'Completed', description: 'External transfer', customerId: 'C007', balanceAfter: 73200.00 },
  { id: 'T035', ref: 'TXN20260402Q4R5', date: '2026-04-02T14:00:00Z', type: 'Deposit', amount: 8000.00, fromAccount: null, toAccount: '1002123456', status: 'Completed', description: 'Monthly salary', customerId: 'C007', balanceAfter: 34500.00 },
  { id: 'T036', ref: 'TXN20260128S6T7', date: '2026-01-28T10:00:00Z', type: 'Deposit', amount: 3450.20, fromAccount: null, toAccount: '1001012345', status: 'Completed', description: 'Initial deposit', customerId: 'C008', balanceAfter: 3450.20 },
  { id: 'T037', ref: 'TXN20260318U8V9', date: '2026-03-18T11:00:00Z', type: 'Withdrawal', amount: 600.00, fromAccount: '1001012345', toAccount: null, status: 'Completed', description: 'ATM withdrawal', customerId: 'C008', balanceAfter: 2850.20 },
  { id: 'T038', ref: 'TXN20260411W0X1', date: '2026-04-11T09:00:00Z', type: 'Deposit', amount: 1200.00, fromAccount: null, toAccount: '1001012345', status: 'Completed', description: 'Partial refund', customerId: 'C008', balanceAfter: 4050.20 },
  { id: 'T039', ref: 'TXN20260417Y2Z3', date: '2026-04-17T14:00:00Z', type: 'Withdrawal', amount: 600.00, fromAccount: '1001012345', toAccount: null, status: 'Completed', description: 'ATM withdrawal', customerId: 'C008', balanceAfter: 3450.20 },
  { id: 'T040', ref: 'TXN20260503A4B5', date: '2026-05-03T10:30:00Z', type: 'Deposit', amount: 3500.00, fromAccount: null, toAccount: '1001123456', status: 'Completed', description: 'Salary credit', customerId: 'C009', balanceAfter: 18280.60 },
  { id: 'T041', ref: 'TXN20260507C6D7', date: '2026-05-07T13:00:00Z', type: 'Transfer', amount: 2000.00, fromAccount: '1001123456', toAccount: '1001567890', status: 'Completed', description: 'Savings transfer', customerId: 'C009', balanceAfter: 16280.60 },
  { id: 'T042', ref: 'TXN20260508E8F9', date: '2026-05-08T09:00:00Z', type: 'Deposit', amount: 4200.00, fromAccount: null, toAccount: '1001345678', status: 'Completed', description: 'Invoice payment', customerId: 'C011', balanceAfter: 10920.50 },
  { id: 'T043', ref: 'TXN20260509G0H1', date: '2026-05-09T14:00:00Z', type: 'Withdrawal', amount: 4200.00, fromAccount: '1001345678', toAccount: null, status: 'Completed', description: 'Rent payment', customerId: 'C011', balanceAfter: 6720.50 },
  { id: 'T044', ref: 'TXN20260406I2J3', date: '2026-04-06T10:00:00Z', type: 'Deposit', amount: 5400.00, fromAccount: null, toAccount: '1000901234', status: 'Completed', description: 'Payroll credit', customerId: 'C007', balanceAfter: 81200.00 },
  { id: 'T045', ref: 'TXN20260320K4L5', date: '2026-03-20T09:00:00Z', type: 'Transfer', amount: 10000.00, fromAccount: '1000567890', toAccount: '1001789012', status: 'Completed', description: 'Business transfer', customerId: 'C003', balanceAfter: 35600.00 },
  { id: 'T046', ref: 'TXN20260408M6N7', date: '2026-04-08T11:00:00Z', type: 'Deposit', amount: 18000.00, fromAccount: null, toAccount: '1000567890', status: 'Completed', description: 'Revenue credit', customerId: 'C003', balanceAfter: 53600.00 },
  { id: 'T047', ref: 'TXN20260501O8P9', date: '2026-05-01T13:00:00Z', type: 'Withdrawal', amount: 8000.00, fromAccount: '1000567890', toAccount: null, status: 'Completed', description: 'Vendor payment', customerId: 'C003', balanceAfter: 45600.00 },
  { id: 'T048', ref: 'TXN20260112Q0R1', date: '2026-01-12T10:00:00Z', type: 'Deposit', amount: 2100.30, fromAccount: null, toAccount: '1000678901', status: 'Completed', description: 'Initial deposit', customerId: 'C004', balanceAfter: 2100.30 },
  { id: 'T049', ref: 'TXN20260228S2T3', date: '2026-02-28T09:00:00Z', type: 'Transfer', amount: 1500.00, fromAccount: '1000789012', toAccount: '1001890123', status: 'Completed', description: 'Emergency transfer', customerId: 'C005', balanceAfter: 8370.00 },
  { id: 'T050', ref: 'TXN20260511U4V5', date: '2026-05-11T10:00:00Z', type: 'Deposit', amount: 2340.00, fromAccount: null, toAccount: '1001789012', status: 'Completed', description: 'Dividend income', customerId: 'DEMO', balanceAfter: 52340.00 },
];

let _branches = [
  { id: 'B001', name: 'Boston Main Branch', city: 'Boston', address: '100 Federal Street, Boston, MA 02110', phone: '6171234567', managerName: 'Robert Hayes', status: 'Active', createdAt: '2020-01-15T00:00:00Z', updatedAt: '2025-06-01T00:00:00Z' },
  { id: 'B002', name: 'Austin Central Branch', city: 'Austin', address: '500 Congress Ave, Austin, TX 78701', phone: '5122345678', managerName: 'Patricia Nguyen', status: 'Active', createdAt: '2020-03-20T00:00:00Z', updatedAt: '2025-07-15T00:00:00Z' },
  { id: 'B003', name: 'Denver West Branch', city: 'Denver', address: '1670 Broadway, Denver, CO 80202', phone: '3033456789', managerName: 'Daniel Kowalski', status: 'Active', createdAt: '2021-05-10T00:00:00Z', updatedAt: '2025-08-20T00:00:00Z' },
  { id: 'B004', name: 'Chicago Loop Branch', city: 'Chicago', address: '77 W Wacker Dr, Chicago, IL 60601', phone: '3124567890', managerName: 'Sandra Kim', status: 'Active', createdAt: '2021-07-01T00:00:00Z', updatedAt: '2025-09-01T00:00:00Z' },
  { id: 'B005', name: 'Miami Beach Branch', city: 'Miami', address: '1200 Brickell Ave, Miami, FL 33131', phone: '3055678901', managerName: 'Carlos Mendez', status: 'Inactive', createdAt: '2022-02-14T00:00:00Z', updatedAt: '2025-11-01T00:00:00Z' },
];

let _loans = [
  { id: 'LN-2026-001', customerId: 'C001', customerName: 'James Mitchell', amount: 50000, purpose: 'Home', tenure: 60, status: 'Approved', appliedAt: '2026-02-10T09:00:00Z', employmentType: 'Salaried', monthlyIncome: 8500, existingEMIs: 0, remarks: 'Strong credit profile', officerId: 'S004', officerName: 'Michael Reeves' },
  { id: 'LN-2026-002', customerId: 'C002', customerName: 'Sophia Rodriguez', amount: 25000, purpose: 'Car', tenure: 36, status: 'Pending', appliedAt: '2026-03-15T10:00:00Z', employmentType: 'Salaried', monthlyIncome: 5200, existingEMIs: 300, remarks: '', officerId: null, officerName: null },
  { id: 'LN-2026-003', customerId: 'C003', customerName: 'Liam Johnson', amount: 150000, purpose: 'Business', tenure: 60, status: 'Disbursed', appliedAt: '2026-01-05T11:00:00Z', employmentType: 'Business', monthlyIncome: 22000, existingEMIs: 1200, remarks: 'Excellent business plan', officerId: 'S004', officerName: 'Michael Reeves' },
  { id: 'LN-2026-004', customerId: 'C004', customerName: 'Olivia Thompson', amount: 15000, purpose: 'Personal', tenure: 24, status: 'Rejected', appliedAt: '2026-02-20T09:00:00Z', employmentType: 'Self-Employed', monthlyIncome: 3000, existingEMIs: 800, remarks: 'Insufficient income for loan amount', officerId: 'S004', officerName: 'Michael Reeves' },
  { id: 'LN-2026-005', customerId: 'C005', customerName: 'Noah Williams', amount: 80000, purpose: 'Home', tenure: 60, status: 'Under Review', appliedAt: '2026-04-01T10:00:00Z', employmentType: 'Salaried', monthlyIncome: 9800, existingEMIs: 500, remarks: '', officerId: 'S004', officerName: 'Michael Reeves' },
  { id: 'LN-2026-006', customerId: 'C006', customerName: 'Emma Davis', amount: 30000, purpose: 'Education', tenure: 48, status: 'Pending', appliedAt: '2026-04-10T11:00:00Z', employmentType: 'Self-Employed', monthlyIncome: 4500, existingEMIs: 0, remarks: '', officerId: null, officerName: null },
  { id: 'LN-2026-007', customerId: 'C007', customerName: 'William Brown', amount: 200000, purpose: 'Business', tenure: 60, status: 'Approved', appliedAt: '2026-03-01T09:00:00Z', employmentType: 'Business', monthlyIncome: 35000, existingEMIs: 2000, remarks: 'High-value business client', officerId: 'S004', officerName: 'Michael Reeves' },
  { id: 'LN-2026-008', customerId: 'C008', customerName: 'Ava Martinez', amount: 20000, purpose: 'Car', tenure: 36, status: 'Under Review', appliedAt: '2026-04-20T10:00:00Z', employmentType: 'Salaried', monthlyIncome: 4800, existingEMIs: 200, remarks: '', officerId: 'S004', officerName: 'Michael Reeves' },
  { id: 'LN-2026-009', customerId: 'C009', customerName: 'James Wilson', amount: 45000, purpose: 'Home', tenure: 60, status: 'Pending', appliedAt: '2026-04-25T11:00:00Z', employmentType: 'Salaried', monthlyIncome: 7200, existingEMIs: 400, remarks: '', officerId: null, officerName: null },
  { id: 'LN-2026-010', customerId: 'C010', customerName: 'Isabella Anderson', amount: 10000, purpose: 'Personal', tenure: 12, status: 'Rejected', appliedAt: '2026-03-20T09:00:00Z', employmentType: 'Salaried', monthlyIncome: 2800, existingEMIs: 900, remarks: 'High debt-to-income ratio', officerId: 'S004', officerName: 'Michael Reeves' },
  { id: 'LN-2026-011', customerId: 'DEMO', customerName: 'Alex Demo', amount: 120000, purpose: 'Home', tenure: 60, status: 'Disbursed', appliedAt: '2025-12-01T09:00:00Z', employmentType: 'Salaried', monthlyIncome: 15000, existingEMIs: 0, remarks: 'Pre-approved customer', officerId: 'S004', officerName: 'Michael Reeves' },
  { id: 'LN-2026-012', customerId: 'DEMO', customerName: 'Alex Demo', amount: 25000, purpose: 'Car', tenure: 36, status: 'Approved', appliedAt: '2026-03-15T10:00:00Z', employmentType: 'Salaried', monthlyIncome: 15000, existingEMIs: 2100, remarks: 'Secondary vehicle loan', officerId: 'S004', officerName: 'Michael Reeves' },
];

let _collateral = [
  { id: 'COL-001', loanId: 'LN-2026-001', type: 'Property', description: '142 Oakwood Drive, Boston — Market value $320,000', uploadedAt: '2026-02-12T10:00:00Z', verified: true, verifiedAt: '2026-02-14T09:00:00Z' },
  { id: 'COL-002', loanId: 'LN-2026-003', type: 'FD', description: 'Fixed Deposit #FD-338821 — $80,000 at City Trust Bank', uploadedAt: '2026-01-07T10:00:00Z', verified: true, verifiedAt: '2026-01-09T09:00:00Z' },
  { id: 'COL-003', loanId: 'LN-2026-003', type: 'Property', description: 'Commercial property at 33 Pine Ave, Denver — Market value $400,000', uploadedAt: '2026-01-07T11:00:00Z', verified: true, verifiedAt: '2026-01-09T10:00:00Z' },
  { id: 'COL-004', loanId: 'LN-2026-005', type: 'Vehicle', description: '2024 BMW X5 — Estimated value $55,000', uploadedAt: '2026-04-03T10:00:00Z', verified: false, verifiedAt: null },
  { id: 'COL-005', loanId: 'LN-2026-007', type: 'Property', description: '88 Walnut Street, Nashville — Market value $450,000', uploadedAt: '2026-03-03T10:00:00Z', verified: true, verifiedAt: '2026-03-05T09:00:00Z' },
  { id: 'COL-006', loanId: 'LN-2026-008', type: 'Vehicle', description: '2025 Toyota Camry — Estimated value $28,000', uploadedAt: '2026-04-22T10:00:00Z', verified: false, verifiedAt: null },
  { id: 'COL-007', loanId: 'LN-2026-011', type: 'Property', description: '200 Demo Street, Boston — Market value $600,000', uploadedAt: '2025-12-03T10:00:00Z', verified: true, verifiedAt: '2025-12-05T09:00:00Z' },
  { id: 'COL-008', loanId: 'LN-2026-012', type: 'Vehicle', description: '2024 Tesla Model 3 — Estimated value $35,000', uploadedAt: '2026-03-17T10:00:00Z', verified: true, verifiedAt: '2026-03-19T09:00:00Z' },
];

let _staff = [
  { id: 'S001', name: 'Admin User', email: 'admin@firstbank.com', role: 'ADMIN', createdAt: '2020-01-01T00:00:00Z', tempPassword: 'Admin@123' },
  { id: 'S002', name: 'Branch Manager Jane', email: 'branchmanager@firstbank.com', role: 'BRANCH_MANAGER', createdAt: '2020-01-01T00:00:00Z', tempPassword: 'Branch@123' },
  { id: 'S003', name: 'CSR Agent Tom', email: 'csr@firstbank.com', role: 'CSR', createdAt: '2020-01-01T00:00:00Z', tempPassword: 'CSR@1234' },
  { id: 'S004', name: 'Michael Reeves', email: 'loanofficer@firstbank.com', role: 'LOAN_OFFICER', createdAt: '2020-01-01T00:00:00Z', tempPassword: 'Loan@1234' },
  { id: 'S005', name: 'Compliance Officer Ann', email: 'compliance@firstbank.com', role: 'COMPLIANCE_OFFICER', createdAt: '2020-01-01T00:00:00Z', tempPassword: 'Comp@1234' },
  { id: 'S006', name: 'Support Agent Dan', email: 'support@firstbank.com', role: 'CSR', createdAt: '2021-06-01T00:00:00Z', tempPassword: 'Supp@1234' },
];

const _demoCustomer = { id: 'DEMO', name: 'Alex Demo', email: 'customer@firstbank.com', role: 'CUSTOMER', avatar: null };

const _roleProfiles = {
  ADMIN: { id: 'S001', name: 'Admin User', email: 'admin@firstbank.com', role: 'ADMIN', avatar: null },
  BRANCH_MANAGER: { id: 'S002', name: 'Branch Manager Jane', email: 'branchmanager@firstbank.com', role: 'BRANCH_MANAGER', avatar: null },
  CSR: { id: 'S003', name: 'CSR Agent Tom', email: 'csr@firstbank.com', role: 'CSR', avatar: null },
  LOAN_OFFICER: { id: 'S004', name: 'Michael Reeves', email: 'loanofficer@firstbank.com', role: 'LOAN_OFFICER', avatar: null },
  COMPLIANCE_OFFICER: { id: 'S005', name: 'Compliance Officer Ann', email: 'compliance@firstbank.com', role: 'COMPLIANCE_OFFICER', avatar: null },
  CUSTOMER: _demoCustomer,
};

const makeFakeJWT = (user) => `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${btoa(JSON.stringify({ sub: user.id, role: user.role }))}.fakesig`;

// ─── Auth ────────────────────────────────────────────────────────────────────
export async function login(email, password) {
  await delay(600);
  const staff = _staff.find(s => s.email === email);
  if (staff) {
    const user = _roleProfiles[staff.role];
    return { token: makeFakeJWT(user), user };
  }
  if (email === 'customer@firstbank.com') {
    return { token: makeFakeJWT(_demoCustomer), user: _demoCustomer };
  }
  throw new Error('Invalid credentials');
}

export async function loginAsRole(role) {
  await delay(200);
  const user = _roleProfiles[role];
  if (!user) throw new Error('Unknown role');
  return { token: makeFakeJWT(user), user };
}

// ─── Customers ───────────────────────────────────────────────────────────────
export async function getCustomers(filters = {}) {
  await delay();
  let list = _customers.filter(c => !c.deleted);
  if (filters.kycStatus && filters.kycStatus !== 'All') list = list.filter(c => c.kycStatus === filters.kycStatus);
  if (filters.search) {
    const q = filters.search.toLowerCase();
    list = list.filter(c => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q));
  }
  return { data: list, total: list.length };
}

export async function getCustomerById(id) {
  await delay();
  const c = _customers.find(c => c.id === id);
  if (!c) throw new Error('Customer not found');
  return c;
}

export async function createCustomer(data) {
  await delay(600);
  const id = 'C' + String(_customers.length + 1).padStart(3, '0');
  const customer = { id, ...data, kycStatus: data.kycStatus || 'Pending', createdAt: new Date().toISOString(), deleted: false };
  _customers.push(customer);
  return customer;
}

export async function updateCustomer(id, data) {
  await delay();
  const idx = _customers.findIndex(c => c.id === id);
  if (idx === -1) throw new Error('Customer not found');
  _customers[idx] = { ..._customers[idx], ...data };
  return _customers[idx];
}

export async function deleteCustomer(id) {
  await delay();
  const idx = _customers.findIndex(c => c.id === id);
  if (idx === -1) throw new Error('Customer not found');
  _customers[idx].deleted = true;
  _customers[idx].deletedAt = new Date().toISOString();
  return { success: true };
}

export async function restoreCustomer(id) {
  await delay();
  const idx = _customers.findIndex(c => c.id === id);
  if (idx === -1) throw new Error('Customer not found');
  _customers[idx].deleted = false;
  _customers[idx].deletedAt = null;
  return _customers[idx];
}

export async function getDeletedCustomers() {
  await delay();
  return _customers.filter(c => c.deleted);
}

export async function updateKYC(id, status) {
  await delay();
  const idx = _customers.findIndex(c => c.id === id);
  if (idx === -1) throw new Error('Customer not found');
  _customers[idx].kycStatus = status;
  _customers[idx].kycUpdatedAt = new Date().toISOString();
  return _customers[idx];
}

// ─── Accounts ────────────────────────────────────────────────────────────────
export async function getAccounts(filters = {}) {
  await delay();
  let list = [..._accounts];
  if (filters.type && filters.type !== 'All') list = list.filter(a => a.type === filters.type);
  if (filters.status && filters.status !== 'All') list = list.filter(a => a.status === filters.status);
  if (filters.search) {
    const q = filters.search.toLowerCase();
    list = list.filter(a => a.accountNumber.includes(q) || a.customerName.toLowerCase().includes(q));
  }
  return { data: list, total: list.length };
}

export async function getAccountById(id) {
  await delay();
  const a = _accounts.find(a => a.id === id);
  if (!a) throw new Error('Account not found');
  return a;
}

export async function createAccount(data) {
  await delay(600);
  const id = 'A' + String(_accounts.length + 1).padStart(3, '0');
  const accountNumber = String(1000000000 + _accounts.length + 1);
  const account = { id, accountNumber, ...data, status: 'Active', createdAt: new Date().toISOString(), interestRate: data.type === 'Savings' ? 2.5 : data.type === 'Checking' ? 0.5 : 0.25, branch: 'Boston Main' };
  _accounts.push(account);
  return account;
}

export async function updateAccountStatus(id, status) {
  await delay();
  const idx = _accounts.findIndex(a => a.id === id);
  if (idx === -1) throw new Error('Account not found');
  _accounts[idx].status = status;
  return _accounts[idx];
}

export async function getAccountsByCustomer(customerId) {
  await delay();
  return _accounts.filter(a => a.customerId === customerId);
}

// ─── Transactions ─────────────────────────────────────────────────────────────
export async function getTransactions(filters = {}) {
  await delay();
  let list = [..._transactions];
  if (filters.type && filters.type !== 'All') list = list.filter(t => t.type === filters.type);
  if (filters.fromDate) list = list.filter(t => t.date >= filters.fromDate);
  if (filters.toDate) list = list.filter(t => t.date <= filters.toDate + 'T23:59:59Z');
  list.sort((a, b) => new Date(b.date) - new Date(a.date));
  return { data: list, total: list.length };
}

export async function getTransactionByRef(ref) {
  await delay();
  const t = _transactions.find(t => t.ref === ref);
  if (!t) throw new Error('Transaction not found');
  return t;
}

export async function getTransactionsByAccount(accountId, filters = {}) {
  await delay();
  const account = _accounts.find(a => a.id === accountId);
  if (!account) return [];
  const num = account.accountNumber;
  let list = _transactions.filter(t => t.fromAccount === num || t.toAccount === num);
  if (filters.fromDate) list = list.filter(t => t.date >= filters.fromDate);
  if (filters.toDate) list = list.filter(t => t.date <= filters.toDate + 'T23:59:59Z');
  list.sort((a, b) => new Date(b.date) - new Date(a.date));
  return list;
}

export async function getTransactionsByCustomer(customerId) {
  await delay();
  const list = _transactions.filter(t => t.customerId === customerId);
  list.sort((a, b) => new Date(b.date) - new Date(a.date));
  return list;
}

export async function createTransaction(data) {
  await delay(700);
  const ref = 'TXN' + new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 8) + Math.random().toString(36).slice(2, 6).toUpperCase();
  const txn = { id: 'T' + String(_transactions.length + 1).padStart(3, '0'), ref, date: new Date().toISOString(), status: 'Completed', ...data };
  _transactions.push(txn);
  return txn;
}

// ─── Branches ────────────────────────────────────────────────────────────────
export async function getBranches() {
  await delay();
  return [..._branches];
}

export async function getBranchById(id) {
  await delay();
  const b = _branches.find(b => b.id === id);
  if (!b) throw new Error('Branch not found');
  return b;
}

export async function createBranch(data) {
  await delay(600);
  const id = 'B' + String(_branches.length + 1).padStart(3, '0');
  const branch = { id, ...data, status: 'Active', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  _branches.push(branch);
  return branch;
}

export async function updateBranch(id, data) {
  await delay();
  const idx = _branches.findIndex(b => b.id === id);
  if (idx === -1) throw new Error('Branch not found');
  _branches[idx] = { ..._branches[idx], ...data, updatedAt: new Date().toISOString() };
  return _branches[idx];
}

// ─── Loans ────────────────────────────────────────────────────────────────────
export async function getLoans(filters = {}) {
  await delay();
  let list = [..._loans];
  if (filters.status && filters.status !== 'All') list = list.filter(l => l.status === filters.status);
  if (filters.customerId) list = list.filter(l => l.customerId === filters.customerId);
  list.sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
  return { data: list, total: list.length };
}

export async function getLoanById(id) {
  await delay();
  const l = _loans.find(l => l.id === id);
  if (!l) throw new Error('Loan not found');
  return l;
}

export async function getLoansByCustomer(customerId) {
  await delay();
  return _loans.filter(l => l.customerId === customerId);
}

export async function applyForLoan(data) {
  await delay(800);
  const year = new Date().getFullYear();
  const seq = String(_loans.length + 1).padStart(3, '0');
  const id = `LN-${year}-${seq}`;
  const loan = { id, ...data, status: 'Pending', appliedAt: new Date().toISOString(), officerId: null, officerName: null, remarks: '' };
  _loans.push(loan);
  return loan;
}

export async function updateLoanStatus(id, status, remarks = '') {
  await delay();
  const idx = _loans.findIndex(l => l.id === id);
  if (idx === -1) throw new Error('Loan not found');
  _loans[idx].status = status;
  if (remarks) _loans[idx].remarks = remarks;
  _loans[idx].decidedAt = new Date().toISOString();
  return _loans[idx];
}

export async function getLoanAudit(loanId) {
  await delay();
  const loan = _loans.find(l => l.id === loanId);
  if (!loan) return [];
  const events = [
    { date: loan.appliedAt, actor: loan.customerName, role: 'CUSTOMER', action: 'Loan Application Submitted', remarks: `Applied for ${loan.purpose} loan of $${loan.amount.toLocaleString()} for ${loan.tenure} months`, icon: 'apply' },
  ];
  const collat = _collateral.filter(c => c.loanId === loanId);
  collat.forEach(c => {
    events.push({ date: c.uploadedAt, actor: 'CSR Agent Tom', role: 'CSR', action: 'Collateral Attached', remarks: `${c.type}: ${c.description}`, icon: 'attach' });
    if (c.verified) {
      events.push({ date: c.verifiedAt, actor: 'CSR Agent Tom', role: 'CSR', action: 'Collateral Verified', remarks: `${c.type} collateral verified successfully`, icon: 'verify' });
    }
  });
  if (['Approved', 'Rejected', 'Disbursed'].includes(loan.status)) {
    events.push({ date: loan.decidedAt || loan.appliedAt, actor: loan.officerName || 'Michael Reeves', role: 'LOAN_OFFICER', action: `Loan ${loan.status}`, remarks: loan.remarks || 'Decision recorded', icon: 'decision' });
  }
  if (loan.status === 'Disbursed') {
    const disbDate = new Date(loan.decidedAt || loan.appliedAt);
    disbDate.setDate(disbDate.getDate() + 3);
    events.push({ date: disbDate.toISOString(), actor: 'Admin User', role: 'ADMIN', action: 'Loan Disbursed', remarks: `Amount of $${loan.amount.toLocaleString()} disbursed to account`, icon: 'disburse' });
  }
  events.sort((a, b) => new Date(a.date) - new Date(b.date));
  return events;
}

export async function getCollateral(loanId) {
  await delay();
  return _collateral.filter(c => c.loanId === loanId);
}

export async function addCollateral(loanId, data) {
  await delay(600);
  const id = 'COL-' + String(_collateral.length + 1).padStart(3, '0');
  const col = { id, loanId, ...data, uploadedAt: new Date().toISOString(), verified: false, verifiedAt: null };
  _collateral.push(col);
  return col;
}

export async function verifyCollateral(loanId, collateralId) {
  await delay();
  const idx = _collateral.findIndex(c => c.id === collateralId && c.loanId === loanId);
  if (idx === -1) throw new Error('Collateral not found');
  _collateral[idx].verified = true;
  _collateral[idx].verifiedAt = new Date().toISOString();
  return _collateral[idx];
}

// ─── Staff ────────────────────────────────────────────────────────────────────
export async function registerStaff(data) {
  await delay(600);
  const id = 'S' + String(_staff.length + 1).padStart(3, '0');
  const member = { id, ...data, createdAt: new Date().toISOString() };
  _staff.push(member);
  return member;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export async function getDashboardStats(role) {
  await delay();
  const pending = _customers.filter(c => c.kycStatus === 'Pending' && !c.deleted).length;
  const verified = _customers.filter(c => c.kycStatus === 'Verified' && !c.deleted).length;
  const rejected = _customers.filter(c => c.kycStatus === 'Rejected' && !c.deleted).length;
  const loansInReview = _loans.filter(l => l.status === 'Under Review').length;
  const loansApproved = _loans.filter(l => l.status === 'Approved').length;
  const loansRejected = _loans.filter(l => l.status === 'Rejected').length;
  const totalCustomers = _customers.filter(c => !c.deleted).length;
  const activeAccounts = _accounts.filter(a => a.status === 'Active').length;
  const pendingLoans = _loans.filter(l => l.status === 'Pending' || l.status === 'Under Review').length;
  const totalBranches = _branches.length;

  const today = new Date().toISOString().slice(0, 10);
  const txnsToday = _transactions.filter(t => t.date.startsWith(today)).length;

  const recentTxns = [..._transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);
  const recentDecisions = _loans.filter(l => ['Approved', 'Rejected'].includes(l.status)).slice(0, 8);

  return {
    stats: { totalCustomers, activeAccounts, pendingLoans, totalBranches, kycPending: pending, kycVerified: verified, kycRejected: rejected, loansInReview, loansApproved, loansRejected, txnsToday, accountsOpenedToday: 7 },
    recentTransactions: recentTxns,
    recentDecisions,
    kycPendingList: _customers.filter(c => c.kycStatus === 'Pending' && !c.deleted),
  };
}

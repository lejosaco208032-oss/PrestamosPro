import { Client, Loan, Payment, SystemSettings, SystemBackup } from '../types';

const STORAGE_KEYS = {
  CLIENTS: 'prestamospro_clients_v2',
  LOANS: 'prestamospro_loans_v2',
  PAYMENTS: 'prestamospro_payments_v2',
  SETTINGS: 'prestamospro_settings_v2'
};

export const DEFAULT_SETTINGS: SystemSettings = {
  companyName: 'PrestamosPro Financiera',
  companyPhone: '8095550199',
  companyAddress: 'Av. Principal #102, Santo Domingo',
  currencySymbol: '$',
  defaultInterestRate: 10,
  defaultTerm: 12,
  defaultFrequency: 'MENSUAL',
  theme: 'light',
  autoSaveCloud: false,
  securityPin: '1234'
};

// Datos Semilla de Ejemplo Inicial
const INITIAL_CLIENTS: Client[] = [
  {
    id: 'cli_1',
    name: 'Carlos Manuel Rosario',
    documentId: '001-1827364-5',
    phone: '8095551234',
    email: 'carlos.rosario@email.com',
    address: 'Calle Las Flores #12, Ensanche Naco',
    createdAt: '2026-01-10T10:00:00.000Z'
  },
  {
    id: 'cli_2',
    name: 'María Elena Fernández',
    documentId: '001-9876543-2',
    phone: '8295555678',
    email: 'maria.fernandez@email.com',
    address: 'Av. Winston Churchill, Apt 4B',
    createdAt: '2026-02-15T14:30:00.000Z'
  },
  {
    id: 'cli_3',
    name: 'José Antonio Rodríguez',
    documentId: '002-0012345-8',
    phone: '8495559012',
    email: 'jose.rodriguez@email.com',
    address: 'Residencial Los Olivos #5',
    createdAt: '2026-03-01T09:15:00.000Z'
  }
];

const INITIAL_LOANS: Loan[] = [
  {
    id: 'prest_1001',
    clientId: 'cli_1',
    clientName: 'Carlos Manuel Rosario',
    clientDoc: '001-1827364-5',
    clientPhone: '8095551234',
    loanType: 'PERSONAL',
    amount: 50000,
    interestRate: 10,
    term: 5,
    paymentFrequency: 'SEMANAL',
    startDate: '2026-07-01',
    status: 'ACTIVO',
    createdAt: '2026-07-01T10:00:00.000Z',
    schedule: [
      { installmentNumber: 1, dueDate: '2026-07-08', paymentAmount: 11000, principalAmount: 10000, interestAmount: 1000, remainingBalance: 44000, status: 'PAGADO', paidAmount: 11000, paidDate: '2026-07-08' },
      { installmentNumber: 2, dueDate: '2026-07-15', paymentAmount: 11000, principalAmount: 10000, interestAmount: 1000, remainingBalance: 33000, status: 'PAGADO', paidAmount: 11000, paidDate: '2026-07-15' },
      { installmentNumber: 3, dueDate: '2026-07-22', paymentAmount: 11000, principalAmount: 10000, interestAmount: 1000, remainingBalance: 22000, status: 'VENCIDO', paidAmount: 0 },
      { installmentNumber: 4, dueDate: '2026-07-29', paymentAmount: 11000, principalAmount: 10000, interestAmount: 1000, remainingBalance: 11000, status: 'PENDIENTE', paidAmount: 0 },
      { installmentNumber: 5, dueDate: '2026-08-05', paymentAmount: 11000, principalAmount: 10000, interestAmount: 1000, remainingBalance: 0, status: 'PENDIENTE', paidAmount: 0 }
    ]
  },
  {
    id: 'prest_1002',
    clientId: 'cli_2',
    clientName: 'María Elena Fernández',
    clientDoc: '001-9876543-2',
    clientPhone: '8295555678',
    loanType: 'VEHICULAR',
    amount: 100000,
    interestRate: 12,
    term: 10,
    paymentFrequency: 'QUINCENAL',
    startDate: '2026-06-15',
    status: 'ACTIVO',
    createdAt: '2026-06-15T11:00:00.000Z',
    schedule: [
      { installmentNumber: 1, dueDate: '2026-06-30', paymentAmount: 11200, principalAmount: 10000, interestAmount: 1200, remainingBalance: 100800, status: 'PAGADO', paidAmount: 11200, paidDate: '2026-06-30' },
      { installmentNumber: 2, dueDate: '2026-07-15', paymentAmount: 11200, principalAmount: 10000, interestAmount: 1200, remainingBalance: 89600, status: 'PAGADO', paidAmount: 11200, paidDate: '2026-07-15' },
      { installmentNumber: 3, dueDate: '2026-07-30', paymentAmount: 11200, principalAmount: 10000, interestAmount: 1200, remainingBalance: 78400, status: 'PENDIENTE', paidAmount: 0 },
      { installmentNumber: 4, dueDate: '2026-08-15', paymentAmount: 11200, principalAmount: 10000, interestAmount: 1200, remainingBalance: 67200, status: 'PENDIENTE', paidAmount: 0 },
      { installmentNumber: 5, dueDate: '2026-08-30', paymentAmount: 11200, principalAmount: 10000, interestAmount: 1200, remainingBalance: 56000, status: 'PENDIENTE', paidAmount: 0 }
    ]
  }
];

const INITIAL_PAYMENTS: Payment[] = [
  {
    id: 'pay_1',
    loanId: 'prest_1001',
    installmentNumber: 1,
    amount: 11000,
    date: '2026-07-08',
    paymentMethod: 'EFECTIVO',
    receiptNumber: 'REC-2026-0001',
    createdAt: '2026-07-08T10:30:00.000Z'
  },
  {
    id: 'pay_2',
    loanId: 'prest_1001',
    installmentNumber: 2,
    amount: 11000,
    date: '2026-07-15',
    paymentMethod: 'TRANSFERENCIA',
    reference: 'TRX-99281',
    receiptNumber: 'REC-2026-0002',
    createdAt: '2026-07-15T15:00:00.000Z'
  }
];

export function getStoredClients(): Client[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CLIENTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(INITIAL_CLIENTS));
      return INITIAL_CLIENTS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error cargando clientes:', e);
    return INITIAL_CLIENTS;
  }
}

export function saveStoredClients(clients: Client[]): void {
  localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
}

export function getStoredLoans(): Loan[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LOANS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(INITIAL_LOANS));
      return INITIAL_LOANS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error cargando préstamos:', e);
    return INITIAL_LOANS;
  }
}

export function saveStoredLoans(loans: Loan[]): void {
  localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(loans));
}

export function getStoredPayments(): Payment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PAYMENTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(INITIAL_PAYMENTS));
      return INITIAL_PAYMENTS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error cargando pagos:', e);
    return INITIAL_PAYMENTS;
  }
}

export function saveStoredPayments(payments: Payment[]): void {
  localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments));
}

export function getStoredSettings(): SystemSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch (e) {
    return DEFAULT_SETTINGS;
  }
}

export function saveStoredSettings(settings: SystemSettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

/**
 * Exporta el sistema completo a objeto JSON para respaldo de seguridad.
 */
export function createSystemBackup(): SystemBackup {
  return {
    version: '2.0.0',
    exportDate: new Date().toISOString(),
    settings: getStoredSettings(),
    clients: getStoredClients(),
    loans: getStoredLoans(),
    payments: getStoredPayments()
  };
}

/**
 * Restaura el sistema desde un objeto de respaldo importado.
 */
export function restoreSystemBackup(backup: SystemBackup): boolean {
  if (!backup || !backup.clients || !backup.loans) return false;
  
  if (backup.clients) saveStoredClients(backup.clients);
  if (backup.loans) saveStoredLoans(backup.loans);
  if (backup.payments) saveStoredPayments(backup.payments);
  if (backup.settings) saveStoredSettings(backup.settings);

  return true;
}

/**
 * Restablece todos los datos de la app a los datos iniciales de muestra.
 */
export function resetSystemToDemo(): void {
  localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(INITIAL_CLIENTS));
  localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(INITIAL_LOANS));
  localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(INITIAL_PAYMENTS));
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
}

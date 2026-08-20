export type PaymentFrequency = 'DIARIO' | 'SEMANAL' | 'QUINCENAL' | 'MENSUAL';

export type LoanType = 'PERSONAL' | 'HIPOTECARIO' | 'VEHICULAR' | 'COMERCIAL' | 'PRENDA' | 'MICROCREDITO';

export type CalculationMethod = 'FRANCES' | 'ALEMAN' | 'AMERICANO' | 'SIMPLE';

export type LoanStatus = 'ACTIVO' | 'COMPLETADO' | 'CANCELADO' | 'MORA';

export type InstallmentStatus = 'PENDIENTE' | 'PAGADO' | 'PARCIAL' | 'VENCIDO';

export type PaymentMethod = 'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA' | 'OTRO';

export interface Client {
  id: string;
  name: string;
  documentId: string; // Cédula / DNI / RUC
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
  createdAt: string;
}

export interface AmortizationScheduleItem {
  installmentNumber: number;
  dueDate: string; // YYYY-MM-DD
  paymentAmount: number; // Cuota fija
  principalAmount: number; // Capital
  interestAmount: number; // Interés
  remainingBalance: number; // Saldo pendiente
  status: InstallmentStatus;
  paidAmount: number;
  paidDate?: string;
  notes?: string;
}

export interface Payment {
  id: string;
  loanId: string;
  installmentNumber: number;
  amount: number;
  date: string;
  paymentMethod: PaymentMethod;
  reference?: string;
  receiptNumber: string;
  notes?: string;
  createdAt: string;
}

export interface Loan {
  id: string;
  clientId: string;
  clientName: string;
  clientDoc: string;
  clientPhone: string;
  loanType?: LoanType | string;
  calculationMethod?: CalculationMethod | string;
  amount: number; // Monto Principal prestado
  interestRate: number; // Tasa de interés global o periódica (%)
  term: number; // Número de cuotas
  paymentFrequency: PaymentFrequency;
  startDate: string; // YYYY-MM-DD
  status: LoanStatus;
  notes?: string;
  createdAt: string;
  schedule: AmortizationScheduleItem[];
}

export interface SystemSettings {
  companyName: string;
  companyPhone: string;
  companyAddress: string;
  currencySymbol: string;
  defaultInterestRate: number;
  defaultTerm: number;
  defaultFrequency: PaymentFrequency;
  theme: 'light' | 'dark' | 'system';
  autoSaveCloud: boolean;
  securityPin?: string;
}

export interface SystemBackup {
  version: string;
  exportDate: string;
  settings: SystemSettings;
  clients: Client[];
  loans: Loan[];
  payments: Payment[];
}

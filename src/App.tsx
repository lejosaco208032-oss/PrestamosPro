import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { ClientsView } from './components/ClientsView';
import { LoansView } from './components/LoansView';
import { CalculatorView } from './components/CalculatorView';
import { DueTodayView } from './components/DueTodayView';
import { SettingsBackupView } from './components/SettingsBackupView';
import { LoanDetailModal } from './components/LoanDetailModal';
import { NewLoanModal } from './components/NewLoanModal';
import { NewClientModal } from './components/NewClientModal';
import { CollectionAlertModal } from './components/CollectionAlertModal';

import { 
  Client, 
  Loan, 
  Payment, 
  SystemSettings, 
  PaymentFrequency, 
  PaymentMethod,
  CalculationMethod,
  SystemBackup 
} from './types';

import { 
  getStoredClients, 
  saveStoredClients, 
  getStoredLoans, 
  saveStoredLoans, 
  getStoredPayments, 
  saveStoredPayments, 
  getStoredSettings, 
  saveStoredSettings,
  restoreSystemBackup,
  resetSystemToDemo
} from './utils/storage';

import { generateAmortizationSchedule, checkAndRefreshLoanStatus, getCollectionAssistantStats } from './utils/loanMath';
import { playAlertChime, playPaymentSuccessChime, sendPushNotification } from './utils/notificationService';

export const App: React.FC = () => {
  // Carga de estado
  const [clients, setClients] = useState<Client[]>(() => getStoredClients());
  const [loans, setLoans] = useState<Loan[]>(() => getStoredLoans());
  const [payments, setPayments] = useState<Payment[]>(() => getStoredPayments());
  const [settings, setSettings] = useState<SystemSettings>(() => getStoredSettings());

  const [currentTab, setCurrentTab] = useState<string>('dashboard');

  // Modales
  const [activeLoanDetail, setActiveLoanDetail] = useState<{ loan: Loan; initialInstallment?: number } | null>(null);
  const [isNewLoanModalOpen, setIsNewLoanModalOpen] = useState(false);
  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);

  const handleOpenLoanDetail = (loan: Loan, installmentNumber?: number) => {
    setActiveLoanDetail({ loan, initialInstallment: installmentNumber });
  };

  // Auto-guardado en localStorage
  useEffect(() => {
    saveStoredClients(clients);
  }, [clients]);

  useEffect(() => {
    saveStoredLoans(loans);
  }, [loans]);

  useEffect(() => {
    saveStoredPayments(payments);
  }, [payments]);

  useEffect(() => {
    saveStoredSettings(settings);
    
    const applyTheme = () => {
      let isDark = false;
      if (settings.theme === 'dark') {
        isDark = true;
      } else if (settings.theme === 'system') {
        isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      } else {
        isDark = false;
      }

      if (isDark) {
        document.documentElement.classList.add('dark');
        document.body.classList.add('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        document.body.classList.remove('dark');
        document.documentElement.setAttribute('data-theme', 'light');
      }
    };

    applyTheme();

    if (settings.theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => applyTheme();
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [settings]);

  // Refrescar estados de cuotas vencidas periodicamente y Monitoreo Automático al abrir el sistema
  useEffect(() => {
    const refreshed = loans.map(l => checkAndRefreshLoanStatus(l));
    setLoans(refreshed);

    // Comprobar si hay alertas de mora para abrir modal de monitoreo automático
    const stats = getCollectionAssistantStats(refreshed);
    if (stats.overdueClientsCount > 0) {
      setIsCollectionModalOpen(true);
      playAlertChime();
      sendPushNotification(
        '⚠️ Alerta de Cobranza Diaria',
        `Tienes ${stats.overdueClientsCount} cliente(s) con cuotas vencidas en mora. Haz clic para revisar.`
      );
    }
  }, []);

  // Handler para cambiar tema (Ciclo: Claro -> Oscuro -> Sistema -> Claro)
  const handleToggleTheme = () => {
    const nextTheme: 'light' | 'dark' | 'system' = 
      settings.theme === 'light' ? 'dark' : 
      settings.theme === 'dark' ? 'system' : 'light';
    setSettings(prev => ({ ...prev, theme: nextTheme }));
  };

  // Registrar un nuevo cliente
  const handleSaveClient = (clientData: {
    name: string;
    documentId: string;
    phone: string;
    email?: string;
    address?: string;
    notes?: string;
  }) => {
    const newClient: Client = {
      id: `cli_${Date.now()}`,
      ...clientData,
      createdAt: new Date().toISOString()
    };
    setClients(prev => [newClient, ...prev]);
  };

  // Editar / Actualizar cliente
  const handleUpdateClient = (updatedClient: Client) => {
    setClients(prev => prev.map(c => c.id === updatedClient.id ? updatedClient : c));
    // Sincronizar nombre y datos de contacto en préstamos vinculados
    setLoans(prevLoans => prevLoans.map(l => {
      if (l.clientId === updatedClient.id) {
        return {
          ...l,
          clientName: updatedClient.name,
          clientDoc: updatedClient.documentId,
          clientPhone: updatedClient.phone
        };
      }
      return l;
    }));
  };

  // Eliminar cliente y sus préstamos asociados
  const handleDeleteClient = (clientId: string) => {
    setClients(prev => prev.filter(c => c.id !== clientId));
    setLoans(prev => prev.filter(l => l.clientId !== clientId));
  };

  // Eliminar préstamo por ID
  const handleDeleteLoan = (loanId: string) => {
    setLoans(prev => prev.filter(l => l.id !== loanId));
    if (activeLoanDetail?.loan.id === loanId) {
      setActiveLoanDetail(null);
    }
  };

  // Guardar nuevo préstamo
  const handleSaveLoan = (loanData: {
    clientId: string;
    clientName: string;
    clientDoc: string;
    clientPhone: string;
    loanType?: string;
    calculationMethod?: CalculationMethod | string;
    amount: number;
    interestRate: number;
    term: number;
    paymentFrequency: PaymentFrequency;
    startDate: string;
    notes?: string;
  }) => {
    const schedule = generateAmortizationSchedule(
      loanData.amount,
      loanData.interestRate,
      loanData.term,
      loanData.paymentFrequency,
      loanData.startDate,
      loanData.calculationMethod || 'FRANCES'
    );

    const newLoan: Loan = {
      id: `prest_${Date.now()}`,
      ...loanData,
      status: 'ACTIVO',
      createdAt: new Date().toISOString(),
      schedule
    };

    setLoans(prev => [newLoan, ...prev]);
  };

  // Registrar Pago de Cuota
  const handleRegisterPayment = (
    loanId: string,
    installmentNum: number,
    amountPaid: number,
    method: PaymentMethod,
    notes?: string
  ) => {
    const nowIso = new Date().toISOString();
    const todayStr = nowIso.split('T')[0];
    const receiptNum = `REC-${Date.now().toString().slice(-6)}`;

    // Crear registro de pago
    const newPayment: Payment = {
      id: `pay_${Date.now()}`,
      loanId,
      installmentNumber: installmentNum,
      amount: amountPaid,
      date: todayStr,
      paymentMethod: method,
      receiptNumber: receiptNum,
      notes,
      createdAt: nowIso
    };

    // Disparar sonido de éxito de cobro
    playPaymentSuccessChime();

    setPayments(prev => [newPayment, ...prev]);

    // Actualizar préstamo y tabla de amortización
    setLoans(prevLoans => {
      return prevLoans.map(loan => {
        if (loan.id !== loanId) return loan;

        const updatedSchedule = loan.schedule.map(item => {
          if (item.installmentNumber !== installmentNum) return item;

          const totalPaidNow = item.paidAmount + amountPaid;
          const status = totalPaidNow >= item.paymentAmount ? 'PAGADO' : 'PARCIAL';

          return {
            ...item,
            paidAmount: totalPaidNow,
            paidDate: todayStr,
            status: status as any
          };
        });

        const updatedLoan = { ...loan, schedule: updatedSchedule };
        return checkAndRefreshLoanStatus(updatedLoan);
      });
    });

    // Si el modal de detalle del préstamo actual está abierto, actualizarlo
    if (activeLoanDetail && activeLoanDetail.loan.id === loanId) {
      setActiveLoanDetail(prev => {
        if (!prev) return null;
        const updatedSchedule = prev.loan.schedule.map(item => {
          if (item.installmentNumber !== installmentNum) return item;
          const totalPaidNow = item.paidAmount + amountPaid;
          return {
            ...item,
            paidAmount: totalPaidNow,
            paidDate: todayStr,
            status: (totalPaidNow >= item.paymentAmount ? 'PAGADO' : 'PARCIAL') as any
          };
        });
        return {
          ...prev,
          loan: checkAndRefreshLoanStatus({ ...prev.loan, schedule: updatedSchedule })
        };
      });
    }
  };

  // Restaurar copia de seguridad
  const handleRestoreBackup = (backup: SystemBackup): boolean => {
    const success = restoreSystemBackup(backup);
    if (success) {
      setClients(getStoredClients());
      setLoans(getStoredLoans());
      setPayments(getStoredPayments());
      setSettings(getStoredSettings());
    }
    return success;
  };

  // Reiniciar a Demo
  const handleResetDemo = () => {
    resetSystemToDemo();
    setClients(getStoredClients());
    setLoans(getStoredLoans());
    setPayments(getStoredPayments());
    setSettings(getStoredSettings());
  };

  // Listas de notificaciones
  const todayStr = new Date().toISOString().split('T')[0];
  const overdueLoans = loans.filter(l => l.status === 'MORA');
  const todayDueLoans = loans.filter(l => 
    l.schedule.some(s => s.dueDate === todayStr && s.status !== 'PAGADO')
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      
      {/* Header Bar Navigation */}
      <Header
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        settings={settings}
        onToggleTheme={handleToggleTheme}
        onOpenNewLoanModal={() => setIsNewLoanModalOpen(true)}
        onOpenCollectionAssistant={() => setIsCollectionModalOpen(true)}
        overdueLoans={overdueLoans}
        todayDueLoans={todayDueLoans}
      />

      {/* Main Content View Container */}
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 space-y-6">
        
        {currentTab === 'dashboard' && (
          <DashboardView
            loans={loans}
            settings={settings}
            onNavigateTab={setCurrentTab}
            onOpenNewLoanModal={() => setIsNewLoanModalOpen(true)}
            onOpenLoanDetail={(loan) => handleOpenLoanDetail(loan)}
            onOpenCollectionAssistant={() => setIsCollectionModalOpen(true)}
          />
        )}

        {currentTab === 'clients' && (
          <ClientsView
            clients={clients}
            loans={loans}
            settings={settings}
            onOpenNewClientModal={() => setIsNewClientModalOpen(true)}
            onUpdateClient={handleUpdateClient}
            onDeleteClient={handleDeleteClient}
            onDeleteLoan={handleDeleteLoan}
            onOpenLoanDetail={(loan) => handleOpenLoanDetail(loan)}
          />
        )}

        {currentTab === 'loans' && (
          <LoansView
            loans={loans}
            settings={settings}
            onOpenNewLoanModal={() => setIsNewLoanModalOpen(true)}
            onOpenLoanDetail={(loan) => handleOpenLoanDetail(loan)}
            onDeleteLoan={handleDeleteLoan}
          />
        )}

        {currentTab === 'calculator' && (
          <CalculatorView
            settings={settings}
            onOpenNewLoanModal={() => setIsNewLoanModalOpen(true)}
          />
        )}

        {currentTab === 'duetoday' && (
          <DueTodayView
            loans={loans}
            settings={settings}
            onRegisterPayment={handleRegisterPayment}
            onOpenLoanDetail={(loan, installmentNumber) => handleOpenLoanDetail(loan, installmentNumber)}
          />
        )}

        {currentTab === 'settings' && (
          <SettingsBackupView
            settings={settings}
            loans={loans}
            onSaveSettings={setSettings}
            onRestoreBackup={handleRestoreBackup}
            onResetDemo={handleResetDemo}
          />
        )}

      </main>

      {/* Modales */}
      {activeLoanDetail && (
        <LoanDetailModal
          loan={activeLoanDetail.loan}
          initialInstallmentToPay={activeLoanDetail.initialInstallment}
          settings={settings}
          onClose={() => setActiveLoanDetail(null)}
          onRegisterPayment={handleRegisterPayment}
          onDeleteLoan={handleDeleteLoan}
        />
      )}

      {isNewLoanModalOpen && (
        <NewLoanModal
          clients={clients}
          settings={settings}
          onClose={() => setIsNewLoanModalOpen(false)}
          onSaveLoan={handleSaveLoan}
          onOpenNewClientModal={() => setIsNewClientModalOpen(true)}
        />
      )}

      {isNewClientModalOpen && (
        <NewClientModal
          onClose={() => setIsNewClientModalOpen(false)}
          onSaveClient={handleSaveClient}
        />
      )}

      {isCollectionModalOpen && (
        <CollectionAlertModal
          loans={loans}
          settings={settings}
          onClose={() => setIsCollectionModalOpen(false)}
          onRegisterPayment={handleRegisterPayment}
          onOpenLoanDetail={(loan, installmentNumber) => {
            setIsCollectionModalOpen(false);
            handleOpenLoanDetail(loan, installmentNumber);
          }}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-6 text-center text-xs text-slate-500 dark:text-slate-400 space-y-1 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xs">
        <p className="font-medium">
          © 2026 <span className="font-bold text-slate-700 dark:text-slate-300">{settings.companyName || 'PrestamosPro Fina'}</span> | Sistema Profesional de Gestión de Préstamos v2.0
        </p>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Desarrollado por <span className="font-bold text-slate-700 dark:text-slate-300">lejosaco</span>
        </p>
      </footer>

    </div>
  );
};

export default App;

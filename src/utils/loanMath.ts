import { Loan, AmortizationScheduleItem, PaymentFrequency, CalculationMethod, InstallmentStatus } from '../types';

/**
 * Genera la tabla de amortización para un préstamo según el sistema de cálculo elegido:
 * - FRANCES: Cuota fija constante (Amortización progresiva)
 * - ALEMAN: Capital constante y cuota decreciente
 * - AMERICANO: Pago solo de intereses periódicos y devolución del capital en la última cuota
 * - SIMPLE: Interés directo / Flat rate repartido equitativamente
 */
export function generateAmortizationSchedule(
  amount: number,
  interestRatePercent: number,
  termInInstallments: number,
  frequency: PaymentFrequency,
  startDateStr: string,
  method: CalculationMethod | string = 'FRANCES'
): AmortizationScheduleItem[] {
  const schedule: AmortizationScheduleItem[] = [];
  
  if (amount <= 0 || termInInstallments <= 0) return schedule;

  const rate = (interestRatePercent || 0) / 100;
  let currentDate = new Date(startDateStr);

  if (method === 'FRANCES') {
    // Sistema Francés: Cuotas Fijas (PMT)
    let pmt = 0;
    if (rate === 0) {
      pmt = amount / termInInstallments;
    } else {
      const pow = Math.pow(1 + rate, termInInstallments);
      pmt = amount * ((rate * pow) / (pow - 1));
    }
    pmt = Math.round(pmt * 100) / 100;

    let balance = amount;

    for (let i = 1; i <= termInInstallments; i++) {
      if (i > 1) {
        currentDate = addFrequencyPeriod(currentDate, frequency);
      }
      const dueDateIso = currentDate.toISOString().split('T')[0];

      const interestAmount = Math.round(balance * rate * 100) / 100;
      let principalAmount = Math.round((pmt - interestAmount) * 100) / 100;

      if (i === termInInstallments) {
        principalAmount = balance;
      }

      const totalPayment = Math.round((principalAmount + interestAmount) * 100) / 100;
      balance = Math.max(0, Math.round((balance - principalAmount) * 100) / 100);

      schedule.push({
        installmentNumber: i,
        dueDate: dueDateIso,
        paymentAmount: totalPayment,
        principalAmount,
        interestAmount,
        remainingBalance: balance,
        status: 'PENDIENTE',
        paidAmount: 0
      });
    }

  } else if (method === 'ALEMAN') {
    // Sistema Alemán: Amortización de Capital Constante
    const fixedPrincipal = Math.round((amount / termInInstallments) * 100) / 100;
    let balance = amount;

    for (let i = 1; i <= termInInstallments; i++) {
      if (i > 1) {
        currentDate = addFrequencyPeriod(currentDate, frequency);
      }
      const dueDateIso = currentDate.toISOString().split('T')[0];

      const interestAmount = Math.round(balance * rate * 100) / 100;
      let principalAmount = i === termInInstallments ? balance : fixedPrincipal;
      const totalPayment = Math.round((principalAmount + interestAmount) * 100) / 100;

      balance = Math.max(0, Math.round((balance - principalAmount) * 100) / 100);

      schedule.push({
        installmentNumber: i,
        dueDate: dueDateIso,
        paymentAmount: totalPayment,
        principalAmount,
        interestAmount,
        remainingBalance: balance,
        status: 'PENDIENTE',
        paidAmount: 0
      });
    }

  } else if (method === 'AMERICANO') {
    // Sistema Americano: Solo interés en cuotas 1..n-1, capital total al final
    const interestPerPeriod = Math.round(amount * rate * 100) / 100;
    let balance = amount;

    for (let i = 1; i <= termInInstallments; i++) {
      if (i > 1) {
        currentDate = addFrequencyPeriod(currentDate, frequency);
      }
      const dueDateIso = currentDate.toISOString().split('T')[0];

      const isLast = i === termInInstallments;
      const principalAmount = isLast ? balance : 0;
      const interestAmount = interestPerPeriod;
      const totalPayment = Math.round((principalAmount + interestAmount) * 100) / 100;

      balance = isLast ? 0 : amount;

      schedule.push({
        installmentNumber: i,
        dueDate: dueDateIso,
        paymentAmount: totalPayment,
        principalAmount,
        interestAmount,
        remainingBalance: balance,
        status: 'PENDIENTE',
        paidAmount: 0
      });
    }

  } else {
    // Sistema SIMPLE / Directo / Flat
    const totalInterest = amount * rate;
    const principalPerInstallment = Math.round((amount / termInInstallments) * 100) / 100;
    const interestPerInstallment = Math.round((totalInterest / termInInstallments) * 100) / 100;

    let balance = amount;

    for (let i = 1; i <= termInInstallments; i++) {
      if (i > 1) {
        currentDate = addFrequencyPeriod(currentDate, frequency);
      }
      const dueDateIso = currentDate.toISOString().split('T')[0];

      const isLast = i === termInInstallments;
      const principalAmount = isLast ? balance : principalPerInstallment;
      const interestAmount = interestPerInstallment;
      const totalPayment = Math.round((principalAmount + interestAmount) * 100) / 100;

      balance = Math.max(0, Math.round((balance - principalAmount) * 100) / 100);

      schedule.push({
        installmentNumber: i,
        dueDate: dueDateIso,
        paymentAmount: totalPayment,
        principalAmount,
        interestAmount,
        remainingBalance: balance,
        status: 'PENDIENTE',
        paidAmount: 0
      });
    }
  }

  return schedule;
}

/**
 * Añade período según la frecuencia
 */
export function addFrequencyPeriod(date: Date, frequency: PaymentFrequency): Date {
  const result = new Date(date);
  switch (frequency) {
    case 'DIARIO':
      result.setDate(result.getDate() + 1);
      // Opcional: Saltear domingos
      if (result.getDay() === 0) {
        result.setDate(result.getDate() + 1);
      }
      break;
    case 'SEMANAL':
      result.setDate(result.getDate() + 7);
      break;
    case 'QUINCENAL':
      result.setDate(result.getDate() + 15);
      break;
    case 'MENSUAL':
      result.setMonth(result.getMonth() + 1);
      break;
  }
  return result;
}

/**
 * Evalúa y actualiza los estados de cuotas vencidas basado en la fecha de hoy.
 */
export function checkAndRefreshLoanStatus(loan: Loan): Loan {
  const todayStr = new Date().toISOString().split('T')[0];
  let hasOverdue = false;
  let allPaid = true;

  const updatedSchedule = loan.schedule.map(item => {
    let newStatus: InstallmentStatus = item.status;

    if (item.paidAmount >= item.paymentAmount) {
      newStatus = 'PAGADO';
    } else if (item.paidAmount > 0) {
      if (item.dueDate < todayStr) {
        newStatus = 'VENCIDO';
        hasOverdue = true;
      } else {
        newStatus = 'PARCIAL';
      }
      allPaid = false;
    } else {
      if (item.dueDate < todayStr) {
        newStatus = 'VENCIDO';
        hasOverdue = true;
      } else {
        newStatus = 'PENDIENTE';
      }
      allPaid = false;
    }

    return { ...item, status: newStatus };
  });

  let loanStatus = loan.status;
  if (allPaid) {
    loanStatus = 'COMPLETADO';
  } else if (hasOverdue) {
    loanStatus = 'MORA';
  } else if (loanStatus === 'MORA' && !hasOverdue) {
    loanStatus = 'ACTIVO';
  }

  return {
    ...loan,
    status: loanStatus,
    schedule: updatedSchedule
  };
}

/**
 * Formateador de moneda
 */
export function formatCurrency(amount: number, symbol = '$'): string {
  const formatted = new Intl.NumberFormat('es-DO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
  return `${symbol}${formatted}`;
}

/**
 * Formateador de fecha legible
 */
export function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];
    return `${day}/${month}/${year}`;
  }
  return dateStr;
}

/**
 * Limpia y normaliza número de teléfono para WhatsApp
 */
export function cleanPhoneNumber(phone: string): string {
  return phone.replace(/\D/g, '');
}

/**
 * Genera mensaje de WhatsApp para enviar Estado de Cuenta, Recordatorio o Cobro por Vencimiento
 */
export function generateWhatsAppMessage(
  clientName: string,
  loanId: string,
  companyName: string,
  type: 'REMINDER' | 'SCHEDULE' | 'RECEIPT' | 'OVERDUE',
  details: {
    amount?: number;
    currency?: string;
    dueDate?: string;
    receiptNum?: string;
    paidAmount?: number;
    pendingBalance?: number;
    daysOverdue?: number;
  }
): string {
  const curr = details.currency || '$';
  
  if (type === 'OVERDUE') {
    const days = details.daysOverdue || getDaysOverdue(details.dueDate || '');
    const amountVal = formatCurrency(details.amount || details.pendingBalance || 0, curr);
    
    return `Hola *${clientName}*.\n\n` +
      `Su cuota venció el día *${formatDate(details.dueDate || '')}*.\n\n` +
      `Actualmente presenta un atraso de *${days} ${days === 1 ? 'día' : 'días'}*.\n\n` +
      `Saldo pendiente:\n\n` +
      `*${amountVal}*\n\n` +
      `Le agradecemos realizar el pago lo antes posible.\n\n` +
      `Si ya realizó el pago, por favor ignore este mensaje.\n\n` +
      `Muchas gracias.`;
  }

  if (type === 'REMINDER') {
    return `Hola *${clientName}*, le saludamos de *${companyName}*.\n\n` +
      `Le recordamos que tiene una cuota pendiente del préstamo *#${loanId.slice(-6)}*.\n` +
      `📌 *Monto a pagar:* ${formatCurrency(details.amount || 0, curr)}\n` +
      `📅 *Fecha de vencimiento:* ${formatDate(details.dueDate || '')}\n\n` +
      `Por favor realice su pago a tiempo para mantener su excelente historial crediticio. ¡Muchas gracias!`;
  }
  
  if (type === 'RECEIPT') {
    return `🧾 *COMPROBANTE DE PAGO* - *${companyName}*\n\n` +
      `Cliente: *${clientName}*\n` +
      `Préstamo: *#${loanId.slice(-6)}*\n` +
      `No. Comprobante: *${details.receiptNum || 'REC-001'}*\n\n` +
      `✅ *Monto Pagado:* ${formatCurrency(details.paidAmount || 0, curr)}\n` +
      `📉 *Saldo Restante:* ${formatCurrency(details.pendingBalance || 0, curr)}\n\n` +
      `¡Agradecemos su pago puntual! Quedamos a su servicio.`;
  }

  // Schedule / Estado General
  return `📄 *ESTADO DE CUENTA - ${companyName}*\n\n` +
    `Estimado(a) *${clientName}*,\n` +
    `Adjuntamos el resumen de su préstamo *#${loanId.slice(-6)}*.\n\n` +
    `💰 *Saldo Pendiente Total:* ${formatCurrency(details.pendingBalance || 0, curr)}\n\n` +
    `Cualquier consulta no dude en comunicarse con nosotros.`;
}

/**
 * Calcula los días de mora transcurridos respecto a la fecha de hoy
 */
export function getDaysOverdue(dueDateStr: string): number {
  if (!dueDateStr) return 0;
  const todayStr = new Date().toISOString().split('T')[0];
  if (dueDateStr >= todayStr) return 0;

  const due = new Date(dueDateStr + 'T00:00:00');
  const today = new Date(todayStr + 'T00:00:00');
  const diffTime = today.getTime() - due.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

/**
 * Retorna etiqueta y estilos de color según los Días de Mora:
 * - 0 días = Verde
 * - 1 a 7 días = Amarillo
 * - 8 a 30 días = Naranja
 * - Más de 30 días = Rojo intenso
 */
export function getOverdueDaysBadgeInfo(days: number): {
  label: string;
  badgeClass: string;
  category: 'ZERO' | '1_7' | '8_30' | 'OVER_30';
} {
  if (days <= 0) {
    return {
      label: '0 días',
      badgeClass: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold',
      category: 'ZERO'
    };
  }
  if (days <= 7) {
    return {
      label: `${days} ${days === 1 ? 'día' : 'días'}`,
      badgeClass: 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-extrabold',
      category: '1_7'
    };
  }
  if (days <= 30) {
    return {
      label: `${days} días`,
      badgeClass: 'bg-orange-100 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300 border border-orange-200 dark:border-orange-800 font-extrabold',
      category: '8_30'
    };
  }
  return {
    label: `${days} días`,
    badgeClass: 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 font-black animate-pulse',
    category: 'OVER_30'
  };
}

/**
 * Retorna estadísticas consolidadas para el Asistente Inteligente de Cobranza
 */
export function getCollectionAssistantStats(loans: Loan[]) {
  const todayStr = new Date().toISOString().split('T')[0];

  const overdueClientIds = new Set<string>();
  const upcomingClientIds = new Set<string>();
  const allActiveClientIds = new Set<string>();

  let highestDays = 0;
  let maxOverdueClient: {
    clientName: string;
    clientPhone: string;
    loanId: string;
    daysOverdue: number;
    pendingBalance: number;
    dueDate: string;
    installmentNumber: number;
  } | null = null;

  const overdueItemsList: Array<{
    loan: Loan;
    installmentNumber: number;
    dueDate: string;
    paymentAmount: number;
    paidAmount: number;
    pendingToPay: number;
    daysOverdue: number;
    isOverdue: boolean;
  }> = [];

  loans.forEach(loan => {
    if (loan.status === 'ACTIVO' || loan.status === 'MORA') {
      allActiveClientIds.add(loan.clientId);
    }

    loan.schedule.forEach(item => {
      if (item.status !== 'PAGADO') {
        const pending = item.paymentAmount - item.paidAmount;
        if (pending > 0) {
          const daysOverdue = getDaysOverdue(item.dueDate);

          if (item.dueDate < todayStr || daysOverdue > 0) {
            overdueClientIds.add(loan.clientId);

            overdueItemsList.push({
              loan,
              installmentNumber: item.installmentNumber,
              dueDate: item.dueDate,
              paymentAmount: item.paymentAmount,
              paidAmount: item.paidAmount,
              pendingToPay: pending,
              daysOverdue,
              isOverdue: true
            });

            if (daysOverdue >= highestDays) {
              highestDays = daysOverdue;
              maxOverdueClient = {
                clientName: loan.clientName,
                clientPhone: loan.clientPhone,
                loanId: loan.id,
                daysOverdue,
                pendingBalance: pending,
                dueDate: item.dueDate,
                installmentNumber: item.installmentNumber
              };
            }
          } else {
            // Próximo a vencer (hoy o dentro de los próximos 2 días)
            const due = new Date(item.dueDate + 'T00:00:00');
            const today = new Date(todayStr + 'T00:00:00');
            const diffDays = Math.floor((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            
            if (diffDays <= 2) {
              upcomingClientIds.add(loan.clientId);
            }

            if (item.dueDate === todayStr) {
              overdueItemsList.push({
                loan,
                installmentNumber: item.installmentNumber,
                dueDate: item.dueDate,
                paymentAmount: item.paymentAmount,
                paidAmount: item.paidAmount,
                pendingToPay: pending,
                daysOverdue: 0,
                isOverdue: false
              });
            }
          }
        }
      }
    });
  });

  const overdueCount = overdueClientIds.size;
  const upcomingCount = Array.from(upcomingClientIds).filter(id => !overdueClientIds.has(id)).length;
  const onTimeCount = Math.max(0, allActiveClientIds.size - overdueCount - upcomingCount);

  return {
    overdueClientsCount: overdueCount,
    upcomingClientsCount: upcomingCount,
    onTimeClientsCount: onTimeCount,
    maxOverdueClient,
    overdueItemsList: overdueItemsList.sort((a, b) => b.daysOverdue - a.daysOverdue)
  };
}

/**
 * Retorna información visual y etiqueta formateada para el tipo de préstamo.
 */
export function getLoanTypeInfo(type?: string): { label: string; colorClass: string } {
  switch (type) {
    case 'HIPOTECARIO':
      return { label: 'Hipotecario', colorClass: 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300' };
    case 'VEHICULAR':
      return { label: 'Vehicular', colorClass: 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300' };
    case 'COMERCIAL':
      return { label: 'Comercial', colorClass: 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300' };
    case 'PRENDA':
      return { label: 'Empeño / Prenda', colorClass: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300' };
    case 'MICROCREDITO':
      return { label: 'Microcrédito', colorClass: 'bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300' };
    case 'PERSONAL':
    default:
      return { label: 'Personal', colorClass: 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300' };
  }
}

/**
 * Retorna información visual y descripción para los sistemas de amortización.
 */
export function getCalculationMethodInfo(method?: string): { label: string; shortLabel: string; description: string; badgeColor: string } {
  switch (method) {
    case 'FRANCES':
      return {
        label: 'Sistema Francés (Cuota Fija)',
        shortLabel: 'Sist. Francés',
        description: 'Cuotas periódicas iguales. Al principio paga más interés y al final amortiza más capital.',
        badgeColor: 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
      };
    case 'ALEMAN':
      return {
        label: 'Sistema Alemán (Amortización Constante)',
        shortLabel: 'Sist. Alemán',
        description: 'Abonos a capital fijos. La cuota total disminuye en cada período al bajar el saldo de interés.',
        badgeColor: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
      };
    case 'AMERICANO':
      return {
        label: 'Sistema Americano (Interés Periódico)',
        shortLabel: 'Sist. Americano',
        description: 'Paga únicamente intereses durante las cuotas y devuelve el 100% del capital al final.',
        badgeColor: 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
      };
    case 'SIMPLE':
    default:
      return {
        label: 'Sistema Simple / Directo (Flat Rate)',
        shortLabel: 'Tasa Fija Directa',
        description: 'Cálculo de interés sobre el monto inicial distribuido uniformemente entre las cuotas.',
        badgeColor: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
      };
  }
}


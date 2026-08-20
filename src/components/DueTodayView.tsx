import React, { useState } from 'react';
import { CalendarClock, CheckCircle2, MessageSquare, AlertCircle, Phone, ArrowUpRight, Filter } from 'lucide-react';
import { Loan, SystemSettings } from '../types';
import { formatCurrency, formatDate, generateWhatsAppMessage, cleanPhoneNumber, getDaysOverdue, getOverdueDaysBadgeInfo } from '../utils/loanMath';
import { playPaymentSuccessChime } from '../utils/notificationService';
import confetti from 'canvas-confetti';

interface DueTodayViewProps {
  loans: Loan[];
  settings: SystemSettings;
  onRegisterPayment: (loanId: string, installmentNum: number, amount: number, method: 'EFECTIVO', notes?: string) => void;
  onOpenLoanDetail: (loan: Loan, installmentNumber?: number) => void;
}

export const DueTodayView: React.FC<DueTodayViewProps> = ({
  loans,
  settings,
  onRegisterPayment,
  onOpenLoanDetail
}) => {
  const curr = settings.currencySymbol || '$';
  const todayStr = new Date().toISOString().split('T')[0];
  const [filterDays, setFilterDays] = useState<string>('TODOS');

  // Recopilar todas las cuotas pendientes para hoy o vencidas
  const dueItems: Array<{
    loan: Loan;
    installmentNumber: number;
    dueDate: string;
    paymentAmount: number;
    paidAmount: number;
    daysOverdue: number;
    isOverdue: boolean;
  }> = [];

  loans.forEach(loan => {
    loan.schedule.forEach(item => {
      if (item.status !== 'PAGADO') {
        const pending = item.paymentAmount - item.paidAmount;
        if (pending > 0 && (item.dueDate === todayStr || item.dueDate < todayStr)) {
          const days = getDaysOverdue(item.dueDate);
          dueItems.push({
            loan,
            installmentNumber: item.installmentNumber,
            dueDate: item.dueDate,
            paymentAmount: item.paymentAmount,
            paidAmount: item.paidAmount,
            daysOverdue: days,
            isOverdue: item.dueDate < todayStr
          });
        }
      }
    });
  });

  // Filtrar cuotas por Días de Mora
  const filteredItems = dueItems.filter(item => {
    if (filterDays === 'TODOS') return true;
    if (filterDays === 'TODAY') return item.daysOverdue === 0;
    if (filterDays === '1') return item.daysOverdue === 1;
    if (filterDays === '2') return item.daysOverdue === 2;
    if (filterDays === '3') return item.daysOverdue === 3;
    if (filterDays === '1_7') return item.daysOverdue >= 1 && item.daysOverdue <= 7;
    if (filterDays === '8_15') return item.daysOverdue >= 8 && item.daysOverdue <= 15;
    if (filterDays === '16_30') return item.daysOverdue >= 16 && item.daysOverdue <= 30;
    if (filterDays === '31_60') return item.daysOverdue >= 31 && item.daysOverdue <= 60;
    if (filterDays === 'OVER_90') return item.daysOverdue > 90;
    return true;
  });

  const handleQuick1ClickPay = (loanId: string, installmentNum: number, amount: number) => {
    try {
      confetti({
        particleCount: 70,
        spread: 50,
        origin: { y: 0.6 }
      });
    } catch (e) {}

    playPaymentSuccessChime();
    onRegisterPayment(loanId, installmentNum, amount, 'EFECTIVO', 'Pago rápido cobrador');
  };

  const handleWhatsAppReminder = (loan: Loan, installmentNum: number, amount: number, dueDate: string, daysOverdue: number) => {
    const msg = generateWhatsAppMessage(
      loan.clientName,
      loan.id,
      settings.companyName,
      daysOverdue > 0 ? 'OVERDUE' : 'REMINDER',
      {
        amount,
        currency: curr,
        dueDate,
        daysOverdue
      }
    );

    const cleanPhone = cleanPhoneNumber(loan.clientPhone);
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarClock className="w-6 h-6 text-amber-500" />
            Hoja de Ruta de Cobros Hoy ({formatDate(todayStr)})
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Listado de cuotas programadas para hoy o atrasadas con monitoreo de días de mora.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Filtro por Días de Mora */}
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={filterDays}
              onChange={(e) => setFilterDays(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              <option value="TODOS">Todos ({dueItems.length})</option>
              <option value="TODAY">Hoy vencen (0 días)</option>
              <option value="1">1 día de mora</option>
              <option value="2">2 días de mora</option>
              <option value="3">3 días de mora</option>
              <option value="1_7">1 - 7 días (Morosos)</option>
              <option value="8_15">8 - 15 días</option>
              <option value="16_30">16 - 30 días</option>
              <option value="31_60">31 - 60 días</option>
              <option value="OVER_90">Más de 90 días</option>
            </select>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-extrabold text-xs shrink-0">
            {filteredItems.length} Filtrados
          </span>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
            ¡Sin Cobros Pendientes!
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            No hay cuotas que coincidan con los criterios seleccionados. Todos los pagos están al día.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[calc(100vh-260px)] min-h-[320px] overflow-y-auto pr-1 sm:pr-2 scrollbar-thin">
          {filteredItems.map(({ loan, installmentNumber, dueDate, paymentAmount, paidAmount, daysOverdue, isOverdue }) => {
            const pendingToPay = paymentAmount - paidAmount;
            const badgeInfo = getOverdueDaysBadgeInfo(daysOverdue);

            return (
              <div
                key={`${loan.id}-${installmentNumber}`}
                className={`bg-white dark:bg-slate-900 border rounded-2xl p-4 sm:p-5 shadow-md hover:shadow-xl transition-all flex flex-col justify-between space-y-4 min-w-0 ${
                  isOverdue ? 'border-rose-300 dark:border-rose-900/60' : 'border-amber-300 dark:border-amber-900/60'
                }`}
              >
                <div className="space-y-3 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-extrabold text-base text-slate-900 dark:text-white truncate">
                        {loan.clientName}
                      </h3>
                      <span className="text-xs text-slate-400 block font-mono mt-0.5 truncate">
                        Préstamo #{loan.id.slice(-6)} | Cuota #{installmentNumber}
                      </span>
                    </div>
                    
                    {/* Badge DÍAS DE MORA */}
                    <div className="text-right shrink-0">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${badgeInfo.badgeClass}`}>
                        {badgeInfo.label} de mora
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800/80 flex justify-between items-center shadow-2xs gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase block truncate">Monto a Cobrar</span>
                      <span className="text-lg font-black text-slate-900 dark:text-white truncate block">
                        {formatCurrency(pendingToPay, curr)}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Fecha Vencimiento</span>
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        {formatDate(dueDate)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex-wrap">
                  <button
                    onClick={() => onOpenLoanDetail(loan, installmentNumber)}
                    className="flex-1 min-w-[130px] py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                    title="Abrir formulario para registrar pago"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Cobrar / Registrar Pago</span>
                  </button>

                  <button
                    onClick={() => handleQuick1ClickPay(loan.id, installmentNumber, pendingToPay)}
                    className="px-3 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1 shrink-0 whitespace-nowrap"
                    title="Cobro rápido con 1-Clic"
                  >
                    <span>1-Clic</span>
                  </button>

                  <button
                    onClick={() => handleWhatsAppReminder(loan, installmentNumber, pendingToPay, dueDate, daysOverdue)}
                    className="p-2.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 rounded-xl transition-colors shrink-0"
                    title="Aviso por WhatsApp"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => onOpenLoanDetail(loan)}
                    className="p-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 rounded-xl transition-colors shrink-0"
                    title="Ver Ficha Completa"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};


import React, { useState } from 'react';
import { 
  AlertTriangle, 
  X, 
  MessageSquare, 
  CheckCircle2, 
  CalendarClock, 
  ArrowUpRight, 
  Volume2, 
  ShieldAlert, 
  Filter, 
  Users, 
  CheckCircle, 
  Clock
} from 'lucide-react';
import { Loan, SystemSettings, PaymentMethod } from '../types';
import { 
  formatCurrency, 
  formatDate, 
  getDaysOverdue, 
  getOverdueDaysBadgeInfo, 
  getCollectionAssistantStats, 
  generateWhatsAppMessage, 
  cleanPhoneNumber 
} from '../utils/loanMath';
import { playPaymentSuccessChime } from '../utils/notificationService';
import confetti from 'canvas-confetti';

interface CollectionAlertModalProps {
  loans: Loan[];
  settings: SystemSettings;
  onClose: () => void;
  onRegisterPayment: (loanId: string, installmentNum: number, amount: number, method: PaymentMethod, notes?: string) => void;
  onOpenLoanDetail: (loan: Loan, installmentNumber?: number) => void;
}

export const CollectionAlertModal: React.FC<CollectionAlertModalProps> = ({
  loans,
  settings,
  onClose,
  onRegisterPayment,
  onOpenLoanDetail
}) => {
  const curr = settings.currencySymbol || '$';
  const [filterDays, setFilterDays] = useState<string>('TODOS');

  const stats = getCollectionAssistantStats(loans);
  const { maxOverdueClient, overdueItemsList } = stats;

  // Filtrado de cuotas en mora/vencidas
  const filteredItems = overdueItemsList.filter(item => {
    if (filterDays === 'TODOS') return true;
    if (filterDays === 'TODAY') return item.daysOverdue === 0;
    if (filterDays === '1') return item.daysOverdue === 1;
    if (filterDays === '2') return item.daysOverdue === 2;
    if (filterDays === '3') return item.daysOverdue === 3;
    if (filterDays === '1_7') return item.daysOverdue >= 1 && item.daysOverdue <= 7;
    if (filterDays === '8_15') return item.daysOverdue >= 8 && item.daysOverdue <= 15;
    if (filterDays === '16_30') return item.daysOverdue >= 16 && item.daysOverdue <= 30;
    if (filterDays === '31_60') return item.daysOverdue >= 31 && item.daysOverdue <= 60;
    if (filterDays === '61_90') return item.daysOverdue >= 61 && item.daysOverdue <= 90;
    if (filterDays === 'OVER_90') return item.daysOverdue > 90;
    return true;
  });

  const handleWhatsAppSend = (loan: Loan, installmentNum: number, pendingToPay: number, dueDate: string, daysOverdue: number) => {
    const msg = generateWhatsAppMessage(
      loan.clientName,
      loan.id,
      settings.companyName,
      'OVERDUE',
      {
        amount: pendingToPay,
        currency: curr,
        dueDate,
        daysOverdue
      }
    );

    const cleanPhone = cleanPhoneNumber(loan.clientPhone);
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleQuickPayment = (loan: Loan, installmentNum: number, amount: number) => {
    try {
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
    } catch (e) {}
    playPaymentSuccessChime();
    onRegisterPayment(loan.id, installmentNum, amount, 'EFECTIVO', 'Pago cobro asistido');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-5xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[90vh]">
        
        {/* Header Modal */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-rose-900/90 via-slate-900 to-indigo-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/30 border border-rose-400/40 text-rose-300 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="font-black text-base sm:text-lg text-white tracking-tight flex items-center gap-2">
                Asistente Inteligente de Cobranza & Alertas Diarias
              </h2>
              <p className="text-xs text-slate-300">
                Supervisión de cuotas vencidas, días de mora y cobros automatizados
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* Contadores Dashboard Alertas */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            
            {/* 🔴 Clientes Vencidos */}
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  <span className="w-3 h-3 rounded-full bg-rose-600 inline-block"></span>
                  Clientes Vencidos
                </div>
                <span className="text-2xl sm:text-3xl font-black text-rose-700 dark:text-rose-300 mt-1 block">
                  🔴 {stats.overdueClientsCount}
                </span>
              </div>
              <AlertTriangle className="w-8 h-8 text-rose-500 opacity-80" />
            </div>

            {/* 🟡 Clientes Próximos a Vencer */}
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  <span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span>
                  Próximos a Vencer
                </div>
                <span className="text-2xl sm:text-3xl font-black text-amber-700 dark:text-amber-300 mt-1 block">
                  🟡 {stats.upcomingClientsCount}
                </span>
              </div>
              <Clock className="w-8 h-8 text-amber-500 opacity-80" />
            </div>

            {/* 🟢 Clientes al Día */}
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span>
                  Clientes al Día
                </div>
                <span className="text-2xl sm:text-3xl font-black text-emerald-700 dark:text-emerald-300 mt-1 block">
                  🟢 {stats.onTimeClientsCount}
                </span>
              </div>
              <CheckCircle className="w-8 h-8 text-emerald-500 opacity-80" />
            </div>

          </div>

          {/* Tarjeta Destacada: Cliente con mayor número de días en mora */}
          {maxOverdueClient && maxOverdueClient.daysOverdue > 0 && (
            <div className="p-4 sm:p-5 bg-gradient-to-r from-rose-950/90 to-rose-900 text-white rounded-2xl border border-rose-800 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/30 text-rose-200 border border-rose-400/30">
                  📌 Cliente con Mayor Días de Mora
                </span>
                <h3 className="text-lg font-black text-white">
                  {maxOverdueClient.clientName} ({maxOverdueClient.daysOverdue} días en mora)
                </h3>
                <p className="text-xs text-rose-200 font-medium">
                  Cuota #{maxOverdueClient.installmentNumber} vencida desde el {formatDate(maxOverdueClient.dueDate)} | Saldo Pendiente: <strong className="text-white text-sm">{formatCurrency(maxOverdueClient.pendingBalance, curr)}</strong>
                </p>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={() => {
                    const foundLoan = loans.find(l => l.id === maxOverdueClient!.loanId);
                    if (foundLoan) {
                      handleWhatsAppSend(
                        foundLoan,
                        maxOverdueClient!.installmentNumber,
                        maxOverdueClient!.pendingBalance,
                        maxOverdueClient!.dueDate,
                        maxOverdueClient!.daysOverdue
                      );
                    }
                  }}
                  className="flex-1 sm:flex-initial px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Cobrar WhatsApp</span>
                </button>
              </div>
            </div>
          )}

          {/* Filtros por Días de Mora */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Filter className="w-4 h-4 text-indigo-500" />
              <span>Listado de Cuotas Atrasadas y Pendientes ({filteredItems.length})</span>
            </h3>

            <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1">
              <span className="text-xs font-bold text-slate-400 shrink-0">Filtrar:</span>
              <select
                value={filterDays}
                onChange={(e) => setFilterDays(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-bold text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="TODOS">Todas las cuotas</option>
                <option value="TODAY">Hoy Vencen (0 días)</option>
                <option value="1">1 día de mora</option>
                <option value="2">2 días de mora</option>
                <option value="3">3 días de mora</option>
                <option value="1_7">1 a 7 días de mora</option>
                <option value="8_15">8 a 15 días de mora</option>
                <option value="16_30">16 a 30 días de mora</option>
                <option value="31_60">31 a 60 días de mora</option>
                <option value="61_90">61 a 90 días de mora</option>
                <option value="OVER_90">Más de 90 días</option>
              </select>
            </div>
          </div>

          {/* Tabla de Cobros en Mora */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">Cliente / Teléfono</th>
                    <th className="p-3">Préstamo</th>
                    <th className="p-3">Vencimiento</th>
                    <th className="p-3 text-center">DÍAS DE MORA</th>
                    <th className="p-3 text-right">Saldo Pendiente</th>
                    <th className="p-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-semibold">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        No hay cuotas que coincidan con el filtro seleccionado.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map(item => {
                      const badgeInfo = getOverdueDaysBadgeInfo(item.daysOverdue);

                      return (
                        <tr 
                          key={`modal-item-${item.loan.id}-${item.installmentNumber}`}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="p-3">
                            <span className="font-extrabold text-slate-900 dark:text-white block">
                              {item.loan.clientName}
                            </span>
                            <span className="text-[11px] text-slate-400 block font-mono">
                              {item.loan.clientPhone || 'Sin teléfono'}
                            </span>
                          </td>

                          <td className="p-3">
                            <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                              #{item.loan.id.slice(-6)}
                            </span>
                            <span className="text-[10px] text-slate-400 block">
                              Cuota #{item.installmentNumber}
                            </span>
                          </td>

                          <td className="p-3 text-slate-600 dark:text-slate-300">
                            {formatDate(item.dueDate)}
                          </td>

                          {/* Columna DÍAS DE MORA */}
                          <td className="p-3 text-center">
                            <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-black uppercase ${badgeInfo.badgeClass}`}>
                              {badgeInfo.label}
                            </span>
                          </td>

                          <td className="p-3 text-right font-black text-slate-900 dark:text-white text-sm">
                            {formatCurrency(item.pendingToPay, curr)}
                          </td>

                          <td className="p-3">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleWhatsAppSend(item.loan, item.installmentNumber, item.pendingToPay, item.dueDate, item.daysOverdue)}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-2xs transition-colors flex items-center gap-1"
                                title="Enviar mensaje de WhatsApp"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">WhatsApp</span>
                              </button>

                              <button
                                onClick={() => {
                                  onClose();
                                  onOpenLoanDetail(item.loan, item.installmentNumber);
                                }}
                                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-2xs transition-colors flex items-center gap-1"
                                title="Registrar Pago de esta cuota"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Cobrar</span>
                              </button>

                              <button
                                onClick={() => {
                                  onClose();
                                  onOpenLoanDetail(item.loan);
                                }}
                                className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                title="Ver Ficha Préstamo"
                              >
                                <ArrowUpRight className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between shrink-0">
          <p className="text-xs text-slate-500 font-medium hidden sm:block">
            El monitoreo automatizado evalúa las cuotas diariamente al abrir la aplicación.
          </p>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors"
          >
            Entendido, Cerrar
          </button>
        </div>

      </div>
    </div>
  );
};

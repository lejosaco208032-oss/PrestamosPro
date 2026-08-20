import React, { useState } from 'react';
import { 
  X, 
  CheckCircle2, 
  Share2, 
  Printer, 
  Calendar, 
  DollarSign, 
  Clock, 
  AlertCircle,
  CreditCard,
  MessageSquare,
  Sparkles,
  ChevronDown,
  Trash2
} from 'lucide-react';
import { Loan, SystemSettings, PaymentMethod } from '../types';
import { formatCurrency, formatDate, cleanPhoneNumber, generateWhatsAppMessage, getLoanTypeInfo, getCalculationMethodInfo, getDaysOverdue, getOverdueDaysBadgeInfo } from '../utils/loanMath';
import { printPaymentReceipt } from '../utils/exportUtils';
import { exportSingleLoanToPdf, exportSingleLoanToExcel, printSingleLoanReport } from '../utils/pdfExcelPrintUtils';
import { PinVerificationModal } from './PinVerificationModal';
import confetti from 'canvas-confetti';

interface LoanDetailModalProps {
  loan: Loan;
  settings: SystemSettings;
  initialInstallmentToPay?: number;
  onClose: () => void;
  onRegisterPayment: (loanId: string, installmentNum: number, amount: number, method: PaymentMethod, notes?: string) => void;
  onDeleteLoan?: (loanId: string) => void;
}

export const LoanDetailModal: React.FC<LoanDetailModalProps> = ({
  loan,
  settings,
  initialInstallmentToPay,
  onClose,
  onRegisterPayment,
  onDeleteLoan
}) => {
  const curr = settings.currencySymbol || '$';
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);

  // Calcular monto inicial si viene una cuota preseleccionada
  const initialItem = initialInstallmentToPay
    ? loan.schedule.find(s => s.installmentNumber === initialInstallmentToPay)
    : undefined;
  const initialDefaultAmount = initialItem
    ? Math.max(0, initialItem.paymentAmount - initialItem.paidAmount)
    : 0;

  // Estado para el modal/sección de registrar pago
  const [selectedInstallmentNum, setSelectedInstallmentNum] = useState<number | null>(
    initialInstallmentToPay || null
  );
  const [paymentAmountInput, setPaymentAmountInput] = useState<string>(
    initialDefaultAmount > 0 ? initialDefaultAmount.toString() : ''
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('EFECTIVO');
  const [paymentNotes, setPaymentNotes] = useState<string>('');
  const [showPayForm, setShowPayForm] = useState(Boolean(initialInstallmentToPay));

  // Abrir formulario para pagar una cuota específica
  const handleOpenPayForm = (installmentNum: number, defaultAmount: number) => {
    setSelectedInstallmentNum(installmentNum);
    setPaymentAmountInput(defaultAmount.toString());
    setShowPayForm(true);
  };

  // Confirmar y registrar pago
  const handleConfirmPayment = () => {
    if (!selectedInstallmentNum) return;
    const amountNum = parseFloat(paymentAmountInput);
    if (isNaN(amountNum) || amountNum <= 0) {
      alert('Por favor ingrese un monto válido.');
      return;
    }

    // Disparar confetti de celebración por pago registrado
    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 }
      });
    } catch (e) {
      // Ignorar si confetti falla
    }

    onRegisterPayment(loan.id, selectedInstallmentNum, amountNum, paymentMethod, paymentNotes);
    setShowPayForm(false);
    setSelectedInstallmentNum(null);
  };

  // Función INDEPENDIENTE para compartir recibo o recordatorio por WhatsApp
  const handleWhatsAppShare = (
    type: 'REMINDER' | 'SCHEDULE' | 'RECEIPT' | 'OVERDUE',
    installmentNum?: number
  ) => {
    const item = installmentNum ? loan.schedule.find(s => s.installmentNumber === installmentNum) : undefined;
    
    let pendingBal = 0;
    loan.schedule.forEach(s => pendingBal += Math.max(0, s.paymentAmount - s.paidAmount));

    const daysOverdue = item ? getDaysOverdue(item.dueDate) : 0;
    const shareType = (type === 'REMINDER' && daysOverdue > 0) ? 'OVERDUE' : type;

    const msg = generateWhatsAppMessage(
      loan.clientName,
      loan.id,
      settings.companyName,
      shareType,
      {
        amount: item ? item.paymentAmount - item.paidAmount : loan.amount,
        currency: curr,
        dueDate: item ? item.dueDate : loan.startDate,
        receiptNum: `REC-${loan.id.slice(-4)}-${installmentNum || '01'}`,
        paidAmount: item ? item.paidAmount : 0,
        pendingBalance: pendingBal,
        daysOverdue
      }
    );

    const cleanPhone = cleanPhoneNumber(loan.clientPhone);
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
    window.open(whatsappUrl, '_blank');
  };

  // Imprimir comprobante de pago
  const handlePrintReceipt = (installmentNum: number, paidAmount: number) => {
    printPaymentReceipt(
      loan,
      installmentNum,
      paidAmount,
      new Date().toISOString().split('T')[0],
      `REC-${loan.id.slice(-4)}-${installmentNum}`,
      'EFECTIVO',
      settings
    );
  };

  const paidCuotas = loan.schedule.filter(s => s.status === 'PAGADO').length;
  const progress = Math.round((paidCuotas / loan.term) * 100);

  let totalPendingBalance = 0;
  loan.schedule.forEach(s => totalPendingBalance += Math.max(0, s.paymentAmount - s.paidAmount));

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-extrabold text-lg text-slate-900 dark:text-white">
                Préstamo #{loan.id.slice(-6)}
              </h2>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${getLoanTypeInfo(loan.loanType).colorClass}`}>
                {getLoanTypeInfo(loan.loanType).label}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${getCalculationMethodInfo(loan.calculationMethod).badgeColor}`}>
                {getCalculationMethodInfo(loan.calculationMethod).shortLabel}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                loan.status === 'ACTIVO' ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300' :
                loan.status === 'MORA' ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300' :
                'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
              }`}>
                {loan.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">
              Cliente: {loan.clientName} | Doc: {loan.clientDoc} | Tel: {loan.clientPhone}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap self-end sm:self-auto">
            {/* Botones de Exportación e Impresión Individual */}
            <button
              onClick={() => exportSingleLoanToPdf(loan, settings)}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl transition-colors flex items-center gap-1 shadow-2xs"
              title="Exportar Ficha Individual a PDF"
            >
              📄 PDF Individual
            </button>

            <button
              onClick={() => exportSingleLoanToExcel(loan, settings)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl transition-colors flex items-center gap-1 shadow-2xs"
              title="Exportar Ficha Individual a Excel"
            >
              📊 Excel Individual
            </button>

            <button
              onClick={() => printSingleLoanReport(loan, settings)}
              className="px-3 py-1.5 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white text-xs font-black rounded-xl transition-colors flex items-center gap-1 shadow-2xs"
              title="Imprimir Ficha Individual"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir</span>
            </button>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors shrink-0 ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body Scrollable */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          
          {/* Tarjetas de Resumen Financiero */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Monto Principal</span>
              <span className="text-base font-black text-slate-900 dark:text-white">
                {formatCurrency(loan.amount, curr)}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Tasa de Interés</span>
              <span className="text-base font-black text-indigo-600 dark:text-indigo-400">
                {loan.interestRate}% ({loan.paymentFrequency})
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Saldo Pendiente</span>
              <span className="text-base font-black text-amber-600 dark:text-amber-400">
                {formatCurrency(totalPendingBalance, curr)}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Avance</span>
              <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                {progress}% ({paidCuotas}/{loan.term})
              </span>
            </div>
          </div>

          {/* Botones independientes para enviar por WhatsApp */}
          <div className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">
                  Compartir Estado por WhatsApp (Opcional & Independiente)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Envía el resumen de cuotas o recordatorios de pago directamente al cliente cuando tú lo desees.
                </p>
              </div>
            </div>

            <button
              onClick={() => handleWhatsAppShare('SCHEDULE')}
              className="w-full sm:w-auto px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Enviar Estado General</span>
            </button>
          </div>

          {/* Formulario de Pago Emergente cuando se selecciona una cuota */}
          {showPayForm && selectedInstallmentNum && (
            <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 space-y-4 animate-in fade-in slide-in-from-top-2">
              <div className="flex justify-between items-center pb-2 border-b border-indigo-100 dark:border-indigo-900">
                <h4 className="font-black text-sm text-indigo-950 dark:text-indigo-200 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  Registrar Pago - Cuota #{selectedInstallmentNum}
                </h4>
                <button 
                  onClick={() => setShowPayForm(false)}
                  className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                >
                  Cancelar
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Monto A Recibir ({curr})
                  </label>
                  <input
                    type="number"
                    value={paymentAmountInput}
                    onChange={(e) => setPaymentAmountInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Método de Pago
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="EFECTIVO">Efectivo</option>
                    <option value="TRANSFERENCIA">Transferencia Bancaria</option>
                    <option value="TARJETA">Tarjeta</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Notas Opcionales
                  </label>
                  <input
                    type="text"
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    placeholder="Ej. Depósito #1029"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={handleConfirmPayment}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all"
                >
                  Confirmar y Guardar Pago
                </button>
              </div>
            </div>
          )}

          {/* Tabla de Amortización / Cronograma de Cuotas */}
          <div className="space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Tabla de Amortización & Cuotas
            </h3>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto shadow-2xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 font-extrabold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">#</th>
                    <th className="p-3">Fecha Vencimiento</th>
                    <th className="p-3 text-center">DÍAS DE MORA</th>
                    <th className="p-3 text-right">Cuota Total</th>
                    <th className="p-3 text-right">Capital</th>
                    <th className="p-3 text-right">Interés</th>
                    <th className="p-3 text-right">Saldo Restante</th>
                    <th className="p-3 text-center">Estado</th>
                    <th className="p-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-semibold text-slate-700 dark:text-slate-300">
                  {loan.schedule.map(item => {
                    const isPaid = item.status === 'PAGADO';
                    const isOverdue = item.status === 'VENCIDO';
                    const daysOverdue = getDaysOverdue(item.dueDate);
                    const badgeInfo = getOverdueDaysBadgeInfo(daysOverdue);

                    return (
                      <tr 
                        key={item.installmentNumber}
                        className={isPaid ? 'bg-emerald-50/30 dark:bg-emerald-950/10' : isOverdue ? 'bg-rose-50/30 dark:bg-rose-950/10' : ''}
                      >
                        <td className="p-3 font-bold font-mono">
                          Cuota #{item.installmentNumber}
                        </td>
                        <td className="p-3">
                          {formatDate(item.dueDate)}
                        </td>
                        <td className="p-3 text-center">
                          {!isPaid ? (
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${badgeInfo.badgeClass}`}>
                              {badgeInfo.label}
                            </span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold text-[10px]">
                              0 días
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-right font-bold text-slate-900 dark:text-white">
                          {formatCurrency(item.paymentAmount, curr)}
                        </td>
                        <td className="p-3 text-right text-slate-500">
                          {formatCurrency(item.principalAmount, curr)}
                        </td>
                        <td className="p-3 text-right text-slate-500">
                          {formatCurrency(item.interestAmount, curr)}
                        </td>
                        <td className="p-3 text-right font-mono font-bold">
                          {formatCurrency(item.remainingBalance, curr)}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            isPaid ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300' :
                            isOverdue ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300' :
                            'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {!isPaid ? (
                              <button
                                onClick={() => handleOpenPayForm(item.installmentNumber, item.paymentAmount - item.paidAmount)}
                                className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] rounded-lg shadow-2xs transition-colors"
                              >
                                Cobrar
                              </button>
                            ) : (
                              <>
                                <button
                                  onClick={() => handlePrintReceipt(item.installmentNumber, item.paidAmount)}
                                  className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                  title="Imprimir Recibo"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleWhatsAppShare('RECEIPT', item.installmentNumber)}
                                  className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors"
                                  title="Compartir Comprobante por WhatsApp"
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}

                            {!isPaid && (
                              <button
                                onClick={() => handleWhatsAppShare('REMINDER', item.installmentNumber)}
                                className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors"
                                title="Enviar Recordatorio por WhatsApp"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between">
          <div>
            {onDeleteLoan && (
              <button
                onClick={() => setShowConfirmDelete(true)}
                className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/80 text-rose-600 dark:text-rose-400 font-extrabold text-xs rounded-xl transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Eliminar Préstamo</span>
              </button>
            )}
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-extrabold text-xs rounded-xl transition-colors"
          >
            Cerrar Ventana
          </button>
        </div>

      </div>

      {/* Modal de Confirmación de Eliminación de Préstamo */}
      {showConfirmDelete && !isPinModalOpen && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                ¿Eliminar préstamo #{loan.id.slice(-6)}?
              </h3>
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                Se eliminará permanentemente este préstamo de <strong className="text-slate-900 dark:text-white">{loan.clientName}</strong>. Se requiere ingresar su PIN de seguridad.
              </p>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowConfirmDelete(false)}
                className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  setIsPinModalOpen(true);
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors"
              >
                Continuar a PIN
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Verificación de PIN */}
      {isPinModalOpen && (
        <PinVerificationModal
          isOpen={isPinModalOpen}
          settings={settings}
          title={`Autorizar Eliminación Préstamo #${loan.id.slice(-6)}`}
          description={`Ingrese su PIN de Administrador para confirmar la eliminación permanente del préstamo de ${loan.clientName}.`}
          onSuccess={() => {
            if (onDeleteLoan) {
              onDeleteLoan(loan.id);
            }
            setIsPinModalOpen(false);
            setShowConfirmDelete(false);
            onClose();
          }}
          onClose={() => {
            setIsPinModalOpen(false);
            setShowConfirmDelete(false);
          }}
        />
      )}

    </div>
  );
};

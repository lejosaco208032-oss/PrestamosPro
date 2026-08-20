import React, { useState } from 'react';
import { X, Calculator, Plus, UserPlus, CheckCircle2 } from 'lucide-react';
import { Client, PaymentFrequency, LoanType, CalculationMethod, SystemSettings } from '../types';
import { generateAmortizationSchedule, formatCurrency, getCalculationMethodInfo } from '../utils/loanMath';

interface NewLoanModalProps {
  clients: Client[];
  settings: SystemSettings;
  onClose: () => void;
  onSaveLoan: (loanData: {
    clientId: string;
    clientName: string;
    clientDoc: string;
    clientPhone: string;
    loanType: LoanType;
    calculationMethod: CalculationMethod;
    amount: number;
    interestRate: number;
    term: number;
    paymentFrequency: PaymentFrequency;
    startDate: string;
    notes?: string;
  }) => void;
  onOpenNewClientModal: () => void;
}

export const NewLoanModal: React.FC<NewLoanModalProps> = ({
  clients,
  settings,
  onClose,
  onSaveLoan,
  onOpenNewClientModal
}) => {
  const curr = settings.currencySymbol || '$';

  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id || '');

  React.useEffect(() => {
    if (!selectedClientId && clients.length > 0) {
      setSelectedClientId(clients[0].id);
    } else if (selectedClientId && !clients.some(c => c.id === selectedClientId) && clients.length > 0) {
      setSelectedClientId(clients[0].id);
    }
  }, [clients, selectedClientId]);
  const [loanType, setLoanType] = useState<LoanType>('PERSONAL');
  const [calculationMethod, setCalculationMethod] = useState<CalculationMethod>('FRANCES');
  const [amount, setAmount] = useState<number>(10000);
  const [interestRate, setInterestRate] = useState<number>(settings.defaultInterestRate || 10);
  const [term, setTerm] = useState<number>(settings.defaultTerm || 10);
  const [frequency, setFrequency] = useState<PaymentFrequency>(settings.defaultFrequency || 'SEMANAL');
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState<string>('');

  // Amortización calculada al vuelo según el sistema elegido
  const schedulePreview = generateAmortizationSchedule(amount, interestRate, term, frequency, startDate, calculationMethod);
  const totalInterest = schedulePreview.reduce((acc, currItem) => acc + currItem.interestAmount, 0);
  const totalToPay = amount + totalInterest;
  const installmentAmount = schedulePreview[0]?.paymentAmount || 0;
  const methodInfo = getCalculationMethodInfo(calculationMethod);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find(c => c.id === selectedClientId);
    if (!client) {
      alert('Por favor seleccione un cliente.');
      return;
    }

    if (amount <= 0 || term <= 0) {
      alert('Por favor ingrese valores numéricos válidos.');
      return;
    }

    onSaveLoan({
      clientId: client.id,
      clientName: client.name,
      clientDoc: client.documentId,
      clientPhone: client.phone,
      loanType,
      calculationMethod,
      amount,
      interestRate,
      term,
      paymentFrequency: frequency,
      startDate,
      notes
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/40">
          <div>
            <h2 className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
              <Calculator className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Crear Nuevo Préstamo
            </h2>
            <p className="text-xs text-slate-500">
              Genera la tabla de amortización automatizada para el cliente.
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-white font-bold">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-6">
          
          {/* Selección de Cliente */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Seleccionar Cliente
              </label>
              <button
                type="button"
                onClick={onOpenNewClientModal}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                <UserPlus className="w-3.5 h-3.5" /> + Registrar Nuevo Cliente
              </button>
            </div>

            {clients.length === 0 ? (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 text-amber-800 dark:text-amber-300 text-xs rounded-xl">
                No hay clientes registrados. Por favor haz clic en "Registrar Nuevo Cliente".
              </div>
            ) : (
              <select
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {clients.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} - Doc: {c.documentId} ({c.phone})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Parámetros del Préstamo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Tipo / Modalidad de Préstamo
              </label>
              <select
                value={loanType}
                onChange={(e) => setLoanType(e.target.value as LoanType)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="PERSONAL">Préstamo Personal</option>
                <option value="HIPOTECARIO">Préstamo Hipotecario</option>
                <option value="VEHICULAR">Préstamo Vehicular</option>
                <option value="COMERCIAL">Préstamo Comercial / Pyme</option>
                <option value="PRENDA">Empeño / Garantía Prendaria</option>
                <option value="MICROCREDITO">Microcrédito / San / Diario</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Sistema de Amortización / Cálculo
              </label>
              <select
                value={calculationMethod}
                onChange={(e) => setCalculationMethod(e.target.value as CalculationMethod)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-bold text-sm text-indigo-600 dark:text-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="FRANCES">Sistema Francés (Cuota Fija)</option>
                <option value="ALEMAN">Sistema Alemán (Cuota Decreciente)</option>
                <option value="AMERICANO">Sistema Americano (Interés Solo)</option>
                <option value="SIMPLE">Sistema Simple / Tasa Directa</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Monto Solicitado ({curr})
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                min="100"
                step="100"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-black text-base text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Tasa de Interés (%)
              </label>
              <input
                type="number"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                min="0"
                step="0.5"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-black text-base text-indigo-600 dark:text-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Frecuencia de Pago
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as PaymentFrequency)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="DIARIO">Diario</option>
                <option value="SEMANAL">Semanal</option>
                <option value="QUINCENAL">Quincenal</option>
                <option value="MENSUAL">Mensual</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Número de Cuotas
              </label>
              <input
                type="number"
                value={term}
                onChange={(e) => setTerm(Number(e.target.value))}
                min="1"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-black text-base text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Fecha de Desembolso / Inicio
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Notas / Referencia
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Garantía, observaciones..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-semibold text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

          </div>

          {/* Explicación del sistema seleccionado */}
          <div className="p-3 bg-slate-100 dark:bg-slate-800/80 rounded-xl flex items-center gap-3">
            <span className={`px-2.5 py-1 rounded-lg text-xs font-black shrink-0 ${methodInfo.badgeColor}`}>
              {methodInfo.shortLabel}
            </span>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-tight">
              {methodInfo.description}
            </p>
          </div>

          {/* Resumen Calculado */}
          <div className="p-4 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 grid grid-cols-3 gap-3 text-center">
            <div>
              <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Cuota {frequency.toLowerCase()}</span>
              <span className="text-base font-black text-indigo-700 dark:text-indigo-300">
                {formatCurrency(installmentAmount, curr)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Total Intereses</span>
              <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                {formatCurrency(totalInterest, curr)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Monto Total a Cobrar</span>
              <span className="text-base font-black text-slate-900 dark:text-white">
                {formatCurrency(totalToPay, curr)}
              </span>
            </div>
          </div>

          {/* Footer Form */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={clients.length === 0}
              className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-extrabold text-xs rounded-xl shadow-md transition-all hover:opacity-90 disabled:opacity-50"
            >
              Guardar y Generar Préstamo
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};

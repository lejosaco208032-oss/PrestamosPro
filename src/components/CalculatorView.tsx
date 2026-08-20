import React, { useState } from 'react';
import { Calculator, Printer, ArrowRight, Info } from 'lucide-react';
import { PaymentFrequency, LoanType, CalculationMethod, SystemSettings } from '../types';
import { generateAmortizationSchedule, formatCurrency, formatDate, getCalculationMethodInfo } from '../utils/loanMath';

interface CalculatorViewProps {
  settings: SystemSettings;
  onOpenNewLoanModal: () => void;
}

export const CalculatorView: React.FC<CalculatorViewProps> = ({
  settings,
  onOpenNewLoanModal
}) => {
  const curr = settings.currencySymbol || '$';

  const [loanType, setLoanType] = useState<LoanType>('PERSONAL');
  const [calculationMethod, setCalculationMethod] = useState<CalculationMethod>('FRANCES');
  const [amount, setAmount] = useState<number>(20000);
  const [interestRate, setInterestRate] = useState<number>(10);
  const [term, setTerm] = useState<number>(12);
  const [frequency, setFrequency] = useState<PaymentFrequency>('MENSUAL');
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const schedule = generateAmortizationSchedule(amount, interestRate, term, frequency, startDate, calculationMethod);
  const totalInterest = schedule.reduce((acc, currItem) => acc + currItem.interestAmount, 0);
  const totalToPay = amount + totalInterest;
  const installmentAmount = schedule[0]?.paymentAmount || 0;
  const methodInfo = getCalculationMethodInfo(calculationMethod);

  const handlePrintSimulator = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* Bar Encabezado */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Calculator className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Simulador Crediticio Inmediato
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Calcula cuotas, intereses y desglose de amortización sin afectación de datos.
          </p>
        </div>

        <button
          onClick={handlePrintSimulator}
          className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-2"
        >
          <Printer className="w-4 h-4" />
          <span>Imprimir Simulación</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Parámetros de entrada */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            Ajustar Parámetros
          </h3>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Tipo / Modalidad de Préstamo
            </label>
            <select
              value={loanType}
              onChange={(e) => setLoanType(e.target.value as LoanType)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-bold text-sm text-indigo-600 dark:text-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="FRANCES">Sistema Francés (Cuota Fija)</option>
              <option value="ALEMAN">Sistema Alemán (Cuota Decreciente)</option>
              <option value="AMERICANO">Sistema Americano (Interés Solo)</option>
              <option value="SIMPLE">Sistema Simple / Tasa Directa</option>
            </select>
          </div>

          {/* Info Explicativa */}
          <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-xs text-indigo-700 dark:text-indigo-300">
              <Info className="w-3.5 h-3.5" />
              <span>{methodInfo.label}</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
              {methodInfo.description}
            </p>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Monto a Financiar ({curr})
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              min="100"
              step="500"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-black text-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-black text-lg text-indigo-600 dark:text-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Frecuencia de Pago
            </label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as PaymentFrequency)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="DIARIO">Diario</option>
              <option value="SEMANAL">Semanal</option>
              <option value="QUINCENAL">Quincenal</option>
              <option value="MENSUAL">Mensual</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Plazo (Número de Cuotas)
            </label>
            <input
              type="number"
              value={term}
              onChange={(e) => setTerm(Number(e.target.value))}
              min="1"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-black text-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Fecha de Inicio
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-2">
            <button
              onClick={onOpenNewLoanModal}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 hover:opacity-90"
            >
              <span>Aprobar y Emitir Préstamo</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Resultados y Tabla */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* KPI Cards de Simulación */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center shadow-xs">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Cuota {frequency.toLowerCase()}</span>
              <span className="text-lg sm:text-2xl font-black text-indigo-600 dark:text-indigo-400">
                {formatCurrency(installmentAmount, curr)}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center shadow-xs">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Total Intereses</span>
              <span className="text-lg sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {formatCurrency(totalInterest, curr)}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center shadow-xs">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Monto Final Devolución</span>
              <span className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white">
                {formatCurrency(totalToPay, curr)}
              </span>
            </div>
          </div>

          {/* Tabla Proyectada */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Plan Proyectado de Cuotas ({schedule.length})
            </h3>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto max-h-96">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-extrabold sticky top-0">
                  <tr>
                    <th className="p-2.5">#</th>
                    <th className="p-2.5">Fecha Pago</th>
                    <th className="p-2.5 text-right">Cuota</th>
                    <th className="p-2.5 text-right">Capital</th>
                    <th className="p-2.5 text-right">Interés</th>
                    <th className="p-2.5 text-right">Saldo Restante</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-semibold text-slate-700 dark:text-slate-300">
                  {schedule.map(item => (
                    <tr key={item.installmentNumber} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-2.5 font-bold font-mono">#{item.installmentNumber}</td>
                      <td className="p-2.5">{formatDate(item.dueDate)}</td>
                      <td className="p-2.5 text-right font-black text-slate-900 dark:text-white">
                        {formatCurrency(item.paymentAmount, curr)}
                      </td>
                      <td className="p-2.5 text-right text-slate-500">
                        {formatCurrency(item.principalAmount, curr)}
                      </td>
                      <td className="p-2.5 text-right text-slate-500">
                        {formatCurrency(item.interestAmount, curr)}
                      </td>
                      <td className="p-2.5 text-right font-mono font-bold">
                        {formatCurrency(item.remainingBalance, curr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

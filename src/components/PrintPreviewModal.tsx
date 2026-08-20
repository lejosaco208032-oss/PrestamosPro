import React, { useState } from 'react';
import { X, Printer, FileText, Download, Sliders, CheckCircle2 } from 'lucide-react';
import { Loan, Client, SystemSettings } from '../types';
import { calculateLoanTotals, exportLoansToPdf, exportLoansToExcel, printLoansReport } from '../utils/pdfExcelPrintUtils';
import { formatCurrency, formatDate } from '../utils/loanMath';

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  loans: Loan[];
  settings: SystemSettings;
  title?: string;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  isOpen,
  onClose,
  loans,
  settings,
  title = 'Vista Previa del Reporte'
}) => {
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('landscape');
  const curr = settings.currencySymbol || '$';
  const totals = calculateLoanTotals(loans);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-4xl overflow-hidden my-auto flex flex-col max-h-[90vh]">
        
        {/* Cabecera del Modal */}
        <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 shrink-0">
              <Printer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white truncate">
                {title}
              </h3>
              <p className="text-xs text-slate-500 truncate">
                Confirma la disposición y totales antes de imprimir o descargar
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 rounded-xl transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de Controles de Orientación y Acciones Rápidas */}
        <div className="p-3 sm:p-4 bg-indigo-50/50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1">
              <Sliders className="w-3.5 h-3.5" /> Orientación PDF:
            </span>
            <div className="inline-flex p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-extrabold">
              <button
                onClick={() => setOrientation('portrait')}
                className={`px-3 py-1 rounded-lg transition-colors ${orientation === 'portrait' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 dark:text-slate-400'}`}
              >
                Vertical
              </button>
              <button
                onClick={() => setOrientation('landscape')}
                className={`px-3 py-1 rounded-lg transition-colors ${orientation === 'landscape' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 dark:text-slate-400'}`}
              >
                Horizontal
              </button>
            </div>
          </div>

          {/* Acciones del Modal */}
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            <button
              onClick={() => {
                exportLoansToPdf(loans, settings, 'Vista_Previa', orientation);
              }}
              className="flex-1 sm:flex-initial px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
            >
              <FileText className="w-4 h-4" />
              <span>Descargar PDF</span>
            </button>

            <button
              onClick={() => {
                exportLoansToExcel(loans, settings, 'Vista_Previa');
              }}
              className="flex-1 sm:flex-initial px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Descargar Excel</span>
            </button>

            <button
              onClick={() => {
                printLoansReport(loans, settings, 'Vista Previa');
              }}
              className="flex-1 sm:flex-initial px-3.5 py-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white text-xs font-black rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>

        {/* Hoja de Vista Previa HTML Simulado */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 bg-slate-100 dark:bg-slate-950/60 grow scrollbar-thin">
          <div className={`mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-md space-y-4 text-slate-800 dark:text-slate-200 ${orientation === 'landscape' ? 'max-w-3xl' : 'max-w-xl'}`}>
            
            {/* Encabezado del Documento */}
            <div className="flex justify-between items-start pb-4 border-b border-slate-200 dark:border-slate-800 gap-2">
              <div>
                <h2 className="text-lg font-black text-indigo-600 dark:text-indigo-400">
                  {settings.companyName || 'PrestamosPro'}
                </h2>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                  Reporte General de Operaciones y Créditos
                </p>
              </div>
              <div className="text-right text-xs text-slate-400 font-mono">
                <div>Fecha: {new Date().toLocaleDateString('es-ES')}</div>
                <div>Usuario: Administrador</div>
              </div>
            </div>

            {/* Totales Resumen */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-xs font-extrabold">
              <div>
                <span className="text-[10px] text-slate-400 block uppercase">Registros</span>
                <span className="text-sm text-slate-900 dark:text-white">{totals.totalRecords}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block uppercase">Monto Total</span>
                <span className="text-sm text-indigo-600 dark:text-indigo-400">{formatCurrency(totals.totalPrincipal, curr)}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block uppercase">Total Pagado</span>
                <span className="text-sm text-emerald-600 dark:text-emerald-400">{formatCurrency(totals.totalPaid, curr)}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block uppercase">Saldo Pendiente</span>
                <span className="text-sm text-rose-600 dark:text-rose-400">{formatCurrency(totals.totalPending, curr)}</span>
              </div>
            </div>

            {/* Tabla Muestra */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-indigo-600 text-white font-extrabold">
                  <tr>
                    <th className="p-2.5">ID</th>
                    <th className="p-2.5">Cliente</th>
                    <th className="p-2.5">Doc</th>
                    <th className="p-2.5">Tipo</th>
                    <th className="p-2.5 text-right">Monto</th>
                    <th className="p-2.5 text-center">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {loans.slice(0, 15).map(l => (
                    <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-2 font-mono text-[11px]">#{l.id.slice(-6)}</td>
                      <td className="p-2 font-bold">{l.clientName}</td>
                      <td className="p-2 font-mono text-[11px]">{l.clientDoc}</td>
                      <td className="p-2">{l.loanType || 'PERSONAL'}</td>
                      <td className="p-2 text-right font-black">{formatCurrency(l.amount, curr)}</td>
                      <td className="p-2 text-center font-bold text-[10px]">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {loans.length > 15 && (
              <p className="text-[11px] text-slate-400 text-center italic">
                * Mostrando los primeros 15 registros de {loans.length} en esta vista previa. El archivo final contendrá la totalidad.
              </p>
            )}

          </div>
        </div>

      </div>
    </div>
  );
};

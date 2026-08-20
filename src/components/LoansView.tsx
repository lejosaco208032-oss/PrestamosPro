import React, { useState } from 'react';
import { Banknote, Search, Plus, Filter, CheckCircle2, Clock, AlertTriangle, ChevronRight, Eye, Trash2, ShieldAlert, CheckSquare, Square } from 'lucide-react';
import { Loan, LoanStatus, SystemSettings } from '../types';
import { formatCurrency, formatDate, getLoanTypeInfo, getCalculationMethodInfo } from '../utils/loanMath';
import { PinVerificationModal } from './PinVerificationModal';
import { ExportToolbar } from './ExportToolbar';
import { PrintPreviewModal } from './PrintPreviewModal';
import { exportLoansToPdf, exportSingleLoanToPdf, exportLoansToExcel, exportSingleLoanToExcel, printLoansReport, printSingleLoanReport } from '../utils/pdfExcelPrintUtils';

interface LoansViewProps {
  loans: Loan[];
  settings: SystemSettings;
  onOpenNewLoanModal: () => void;
  onOpenLoanDetail: (loan: Loan) => void;
  onDeleteLoan?: (loanId: string) => void;
}

export const LoansView: React.FC<LoansViewProps> = ({
  loans,
  settings,
  onOpenNewLoanModal,
  onOpenLoanDetail,
  onDeleteLoan
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('TODOS');
  const [typeFilter, setTypeFilter] = useState<string>('TODOS');
  const [loanToDelete, setLoanToDelete] = useState<Loan | null>(null);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);

  // Estados para Selección y Modal de Vista Previa de Impresión
  const [selectedLoanIds, setSelectedLoanIds] = useState<string[]>([]);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);

  const curr = settings.currencySymbol || '$';

  // Filtrado de préstamos
  const filteredLoans = loans.filter(l => {
    const loanTypeInfo = getLoanTypeInfo(l.loanType);
    const matchesSearch = 
      l.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.clientDoc.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loanTypeInfo.label.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = 
      statusFilter === 'TODOS' ||
      l.status === statusFilter;

    const matchesType =
      typeFilter === 'TODOS' ||
      (l.loanType || 'PERSONAL') === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const selectedLoans = loans.filter(l => selectedLoanIds.includes(l.id));

  const toggleSelectAll = () => {
    if (selectedLoanIds.length === filteredLoans.length && filteredLoans.length > 0) {
      setSelectedLoanIds([]);
    } else {
      setSelectedLoanIds(filteredLoans.map(l => l.id));
    }
  };

  const toggleSelectLoan = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedLoanIds.includes(id)) {
      setSelectedLoanIds(selectedLoanIds.filter(item => item !== id));
    } else {
      setSelectedLoanIds([...selectedLoanIds, id]);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Bar de Encabezado */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Banknote className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Gestión de Préstamos
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Consulta y administra todos los préstamos activos, completados y en mora.
          </p>
        </div>

        <button
          onClick={onOpenNewLoanModal}
          className="w-full sm:w-auto px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-extrabold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Crear Nuevo Préstamo</span>
        </button>
      </div>

      {/* Módulo / Barra de Exportación e Impresión Completa */}
      <ExportToolbar
        totalCount={loans.length}
        filteredCount={filteredLoans.length}
        selectedCount={selectedLoans.length}
        onExportPdfAll={() => exportLoansToPdf(loans, settings, 'Todos_los_Registros')}
        onExportPdfFiltered={() => exportLoansToPdf(filteredLoans, settings, 'Filtrados')}
        onExportPdfSelected={() => exportLoansToPdf(selectedLoans, settings, 'Seleccionados')}
        onExportExcelAll={() => exportLoansToExcel(loans, settings, 'Todos_los_Registros')}
        onExportExcelFiltered={() => exportLoansToExcel(filteredLoans, settings, 'Filtrados')}
        onExportExcelSelected={() => exportLoansToExcel(selectedLoans, settings, 'Seleccionados')}
        onPrintAll={() => printLoansReport(loans, settings, 'Todos_los_Registros')}
        onPrintPreview={() => setIsPrintPreviewOpen(true)}
      />

      {/* Buscador y Filtro por Estado con Selección Global */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <button
          onClick={toggleSelectAll}
          className="px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 shrink-0"
          title="Seleccionar o deseleccionar todos los préstamos visibles"
        >
          {selectedLoanIds.length === filteredLoans.length && filteredLoans.length > 0 ? (
            <CheckSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          ) : (
            <Square className="w-4 h-4 text-slate-400" />
          )}
          <span>{selectedLoanIds.length === filteredLoans.length && filteredLoans.length > 0 ? 'Deseleccionar Todos' : 'Seleccionar Visibles'}</span>
        </button>

        <div className="relative flex-1 w-full min-w-[200px]">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por cliente, documento o ID préstamo..."
            className="w-full pl-12 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
          />
        </div>

        {/* Selector de Tipo de Préstamo */}
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="w-full sm:w-auto px-3.5 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs shrink-0"
        >
          <option value="TODOS">Todos los Tipos</option>
          <option value="PERSONAL">Personal</option>
          <option value="HIPOTECARIO">Hipotecario</option>
          <option value="VEHICULAR">Vehicular</option>
          <option value="COMERCIAL">Comercial</option>
          <option value="PRENDA">Empeño / Prenda</option>
          <option value="MICROCREDITO">Microcrédito</option>
        </select>

        {/* Píldoras de Filtro por Estado */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 shrink-0 scrollbar-none flex-wrap sm:flex-nowrap">
          {[
            { id: 'TODOS', label: `Todos (${loans.length})` },
            { id: 'ACTIVO', label: '🟢 Activos' },
            { id: 'MORA', label: '🔴 En Mora' },
            { id: 'COMPLETADO', label: '🔵 Pagados / Antiguos' }
          ].map(statusTab => (
            <button
              key={statusTab.id}
              onClick={() => setStatusFilter(statusTab.id)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-black whitespace-nowrap transition-all ${
                statusFilter === statusTab.id
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {statusTab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Banner de Búsqueda por Persona en LoansView */}
      {searchTerm.trim() !== '' && (
        <div className="p-3 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-900/80 rounded-2xl flex items-center justify-between gap-3 text-xs">
          <span className="font-extrabold text-indigo-900 dark:text-indigo-200">
            📌 Préstamos para: <strong className="underline text-indigo-700 dark:text-indigo-300">"{searchTerm}"</strong> ({filteredLoans.length} préstamo(s) entre activos, morosos y pagados antiguos)
          </span>
          <button
            onClick={() => setSearchTerm('')}
            className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Limpiar Búsqueda
          </button>
        </div>
      )}

      {/* Grid de Préstamos con Scroll Interno */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[calc(100vh-280px)] min-h-[320px] overflow-y-auto pr-1 sm:pr-2 scrollbar-thin">
        {filteredLoans.map(loan => {
          const typeInfo = getLoanTypeInfo(loan.loanType);
          const methodInfo = getCalculationMethodInfo(loan.calculationMethod);
          const paidCuotas = loan.schedule.filter(s => s.status === 'PAGADO').length;
          const progress = Math.round((paidCuotas / loan.term) * 100);

          let totalPending = 0;
          loan.schedule.forEach(s => {
            totalPending += Math.max(0, s.paymentAmount - s.paidAmount);
          });

          const isSelected = selectedLoanIds.includes(loan.id);

          return (
            <div
              key={loan.id}
              onClick={() => onOpenLoanDetail(loan)}
              className={`bg-white dark:bg-slate-900 border rounded-2xl p-4 sm:p-5 shadow-md hover:shadow-xl transition-all cursor-pointer space-y-4 group flex flex-col justify-between min-w-0 ${
                isSelected
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/20 dark:bg-indigo-950/20'
                  : 'border-slate-200 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500'
              }`}
            >
              {/* Cuerpo / Cabecera de la Tarjeta */}
              <div className="space-y-3 min-w-0">
                <div className="flex justify-between items-start gap-2">
                  
                  {/* Casilla de Selección de la Tarjeta */}
                  <button
                    onClick={(e) => toggleSelectLoan(loan.id, e)}
                    className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 shrink-0 mt-0.5"
                    title={isSelected ? 'Deseleccionar' : 'Seleccionar este préstamo'}
                  >
                    {isSelected ? (
                      <CheckSquare className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${typeInfo.colorClass}`}>
                        {typeInfo.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${methodInfo.badgeColor}`}>
                        {methodInfo.shortLabel}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors truncate">
                      {loan.clientName}
                    </h3>
                    <span className="text-xs font-mono font-semibold text-slate-400 block mt-0.5 truncate">
                      Doc: {loan.clientDoc}
                    </span>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                    loan.status === 'ACTIVO' ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300' :
                    loan.status === 'MORA' ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300' :
                    'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                  }`}>
                    {loan.status}
                  </span>
                </div>

                {/* Detalle Financiero del Cuerpo */}
                <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800/80 shadow-2xs">
                  <div>
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Monto Solicitado</span>
                    <span className="text-sm font-black text-slate-900 dark:text-white">
                      {formatCurrency(loan.amount, curr)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Saldo Restante</span>
                    <span className="text-sm font-black text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(totalPending, curr)}
                    </span>
                  </div>
                </div>

                {/* Barra de Progreso del Cuerpo */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-slate-500">
                    <span>Avance: {paidCuotas} de {loan.term} cuotas</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Footer de Tarjeta */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 font-semibold">
                <span>Inicio: {formatDate(loan.startDate)}</span>
                <div className="flex items-center gap-2">
                  {onDeleteLoan && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setLoanToDelete(loan);
                      }}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors"
                      title="Eliminar préstamo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <span className="text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    Ver Plan <Eye className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal de Confirmación Previa para Eliminación */}
      {loanToDelete && !isPinModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                ¿Eliminar préstamo?
              </h3>
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                Vas a eliminar el Préstamo <strong className="text-slate-900 dark:text-white">#{loanToDelete.id.slice(-6)}</strong> por {formatCurrency(loanToDelete.amount, curr)} de <strong className="text-slate-900 dark:text-white">{loanToDelete.clientName}</strong>.
              </p>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setLoanToDelete(null)}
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

      {/* Verification Modal de PIN */}
      {loanToDelete && isPinModalOpen && (
        <PinVerificationModal
          isOpen={isPinModalOpen}
          settings={settings}
          title={`Autorizar Eliminación de Préstamo #${loanToDelete.id.slice(-6)}`}
          description={`Ingrese su PIN de Administrador para confirmar la eliminación permanente del préstamo de ${loanToDelete.clientName}.`}
          onSuccess={() => {
            if (onDeleteLoan) {
              onDeleteLoan(loanToDelete.id);
            }
            setLoanToDelete(null);
            setIsPinModalOpen(false);
          }}
          onClose={() => {
            setIsPinModalOpen(false);
            setLoanToDelete(null);
          }}
        />
      )}

      {/* Modal de Vista Previa antes de Imprimir / Exportar */}
      <PrintPreviewModal
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        loans={selectedLoans.length > 0 ? selectedLoans : filteredLoans}
        settings={settings}
        title={selectedLoans.length > 0 ? `Vista Previa (${selectedLoans.length} Seleccionado(s))` : `Vista Previa (${filteredLoans.length} Filtrado(s))`}
      />

    </div>
  );
};

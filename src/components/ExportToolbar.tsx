import React, { useState } from 'react';
import { FileText, FileSpreadsheet, Printer, Eye, ChevronDown, CheckSquare, Download } from 'lucide-react';

interface ExportToolbarProps {
  totalCount: number;
  filteredCount: number;
  selectedCount: number;
  onExportPdfAll: () => void;
  onExportPdfIndividual?: () => void;
  onExportPdfFiltered: () => void;
  onExportPdfSelected: () => void;
  onExportExcelAll: () => void;
  onExportExcelIndividual?: () => void;
  onExportExcelFiltered: () => void;
  onExportExcelSelected: () => void;
  onPrintAll: () => void;
  onPrintIndividual?: () => void;
  onPrintPreview: () => void;
}

export const ExportToolbar: React.FC<ExportToolbarProps> = ({
  totalCount,
  filteredCount,
  selectedCount,
  onExportPdfAll,
  onExportPdfIndividual,
  onExportPdfFiltered,
  onExportPdfSelected,
  onExportExcelAll,
  onExportExcelIndividual,
  onExportExcelFiltered,
  onExportExcelSelected,
  onPrintAll,
  onPrintIndividual,
  onPrintPreview,
}) => {
  const [isPdfMenuOpen, setIsPdfMenuOpen] = useState(false);
  const [isExcelMenuOpen, setIsExcelMenuOpen] = useState(false);
  const [isPrintMenuOpen, setIsPrintMenuOpen] = useState(false);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-xs space-y-3">
      
      {/* Título de la Barra de Exportación y Totales Contadores */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Download className="w-4 h-4" />
          </div>
          <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wide">
            Módulo de Exportación e Impresión
          </span>
        </div>

        {/* Badges de Conteos */}
        <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-extrabold">
          <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            Total: {totalCount}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
            Filtrados: {filteredCount}
          </span>
          <span className={`px-2.5 py-1 rounded-full ${selectedCount > 0 ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 animate-pulse' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
            Seleccionados: {selectedCount}
          </span>
        </div>
      </div>

      {/* Grid / Flexbox de Botones de Exportación Responsive */}
      <div className="flex flex-wrap items-center gap-2">
        
        {/* GRUPO BOTONES PDF */}
        <div className="relative inline-block text-left flex-1 sm:flex-initial min-w-[140px]">
          <button
            onClick={() => setIsPdfMenuOpen(!isPdfMenuOpen)}
            className="w-full px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow-xs transition-colors flex items-center justify-between gap-1.5"
          >
            <div className="flex items-center gap-1.5">
              <FileText className="w-4 h-4" />
              <span>PDF</span>
            </div>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {isPdfMenuOpen && (
            <div
              className="origin-top-left absolute left-0 mt-2 w-56 rounded-2xl shadow-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 z-50 p-1.5 space-y-1"
              onMouseLeave={() => setIsPdfMenuOpen(false)}
            >
              <button
                onClick={() => { onExportPdfAll(); setIsPdfMenuOpen(false); }}
                className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 rounded-xl transition-colors flex items-center gap-2"
              >
                <span>📄 Exportar PDF (Todo)</span>
              </button>

              <button
                onClick={() => { onExportPdfFiltered(); setIsPdfMenuOpen(false); }}
                className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 rounded-xl transition-colors flex items-center gap-2"
              >
                <span>📄 PDF Filtrado ({filteredCount})</span>
              </button>

              <button
                onClick={() => {
                  if (selectedCount === 0) {
                    alert('Por favor selecciona al menos un registro usando la casilla de verificación.');
                    return;
                  }
                  onExportPdfSelected();
                  setIsPdfMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2 ${selectedCount > 0 ? 'text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/60' : 'text-slate-400 cursor-not-allowed'}`}
              >
                <span>📄 PDF Seleccionado ({selectedCount})</span>
              </button>

              {onExportPdfIndividual && (
                <button
                  onClick={() => { onExportPdfIndividual(); setIsPdfMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 rounded-xl transition-colors flex items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-1.5"
                >
                  <span>📄 PDF Individual</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* GRUPO BOTONES EXCEL */}
        <div className="relative inline-block text-left flex-1 sm:flex-initial min-w-[140px]">
          <button
            onClick={() => setIsExcelMenuOpen(!isExcelMenuOpen)}
            className="w-full px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-xs transition-colors flex items-center justify-between gap-1.5"
          >
            <div className="flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4" />
              <span>Excel</span>
            </div>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {isExcelMenuOpen && (
            <div
              className="origin-top-left absolute left-0 mt-2 w-56 rounded-2xl shadow-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 z-50 p-1.5 space-y-1"
              onMouseLeave={() => setIsExcelMenuOpen(false)}
            >
              <button
                onClick={() => { onExportExcelAll(); setIsExcelMenuOpen(false); }}
                className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950 rounded-xl transition-colors flex items-center gap-2"
              >
                <span>📊 Exportar Excel (Todo)</span>
              </button>

              <button
                onClick={() => { onExportExcelFiltered(); setIsExcelMenuOpen(false); }}
                className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950 rounded-xl transition-colors flex items-center gap-2"
              >
                <span>📊 Excel Filtrado ({filteredCount})</span>
              </button>

              <button
                onClick={() => {
                  if (selectedCount === 0) {
                    alert('Por favor selecciona al menos un registro usando la casilla de verificación.');
                    return;
                  }
                  onExportExcelSelected();
                  setIsExcelMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2 ${selectedCount > 0 ? 'text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/60' : 'text-slate-400 cursor-not-allowed'}`}
              >
                <span>📊 Excel Seleccionado ({selectedCount})</span>
              </button>

              {onExportExcelIndividual && (
                <button
                  onClick={() => { onExportExcelIndividual(); setIsExcelMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950 rounded-xl transition-colors flex items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-1.5"
                >
                  <span>📊 Excel Individual</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* GRUPO BOTONES IMPRESIÓN Y VISTA PREVIA */}
        <div className="relative inline-block text-left flex-1 sm:flex-initial min-w-[140px]">
          <button
            onClick={() => setIsPrintMenuOpen(!isPrintMenuOpen)}
            className="w-full px-3.5 py-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white text-xs font-black rounded-xl shadow-xs transition-colors flex items-center justify-between gap-1.5"
          >
            <div className="flex items-center gap-1.5">
              <Printer className="w-4 h-4" />
              <span>Imprimir</span>
            </div>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {isPrintMenuOpen && (
            <div
              className="origin-top-left absolute left-0 mt-2 w-56 rounded-2xl shadow-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 z-50 p-1.5 space-y-1"
              onMouseLeave={() => setIsPrintMenuOpen(false)}
            >
              <button
                onClick={() => { onPrintAll(); setIsPrintMenuOpen(false); }}
                className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors flex items-center gap-2"
              >
                <span>🖨 Imprimir Todo</span>
              </button>

              {onPrintIndividual && (
                <button
                  onClick={() => { onPrintIndividual(); setIsPrintMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors flex items-center gap-2"
                >
                  <span>🖨 Imprimir Individual</span>
                </button>
              )}

              <button
                onClick={() => { onPrintPreview(); setIsPrintMenuOpen(false); }}
                className="w-full text-left px-3 py-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950 rounded-xl transition-colors flex items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-1.5"
              >
                <span>🖨 Vista Previa</span>
              </button>
            </div>
          )}
        </div>

        {/* BOTÓN DIRECTO DE VISTA PREVIA */}
        <button
          onClick={onPrintPreview}
          className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 shrink-0"
          title="Vista previa antes de imprimir"
        >
          <Eye className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span className="hidden sm:inline">Vista Previa</span>
        </button>

      </div>
    </div>
  );
};

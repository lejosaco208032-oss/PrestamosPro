import React, { useState } from 'react';
import { Settings, Download, Upload, FileSpreadsheet, RefreshCw, ShieldCheck, Database, Building2, Sun, Moon, Laptop, Palette } from 'lucide-react';
import { SystemSettings, SystemBackup, Loan } from '../types';
import { downloadJsonBackup, exportLoansToCsv } from '../utils/exportUtils';
import { PinVerificationModal } from './PinVerificationModal';

interface SettingsBackupViewProps {
  settings: SystemSettings;
  loans: Loan[];
  onSaveSettings: (newSettings: SystemSettings) => void;
  onRestoreBackup: (backup: SystemBackup) => boolean;
  onResetDemo: () => void;
}

export const SettingsBackupView: React.FC<SettingsBackupViewProps> = ({
  settings,
  loans,
  onSaveSettings,
  onRestoreBackup,
  onResetDemo
}) => {
  const [formData, setFormData] = useState<SystemSettings>(settings);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Modales de PIN para Reiniciar, Restaurar y Guardar Cambios
  const [isResetPinOpen, setIsResetPinOpen] = useState(false);
  const [isRestorePinOpen, setIsRestorePinOpen] = useState(false);
  const [pendingRestoreBackup, setPendingRestoreBackup] = useState<SystemBackup | null>(null);
  const [isSettingsPinOpen, setIsSettingsPinOpen] = useState(false);

  React.useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const handleSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Solicitar PIN para autorizar la edición de configuración del sistema
    setIsSettingsPinOpen(true);
  };

  const handleConfirmSaveSettings = () => {
    onSaveSettings(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        setPendingRestoreBackup(json);
        setIsRestorePinOpen(true);
      } catch (err) {
        alert('Error al leer el archivo JSON de respaldo.');
      }
    };
    reader.readAsText(file);
    // Limpiar input file
    e.target.value = '';
  };

  const handleConfirmRestore = () => {
    if (!pendingRestoreBackup) return;
    const success = onRestoreBackup(pendingRestoreBackup);
    if (success) {
      alert('¡Respaldo restaurado con éxito!');
    } else {
      alert('El archivo de respaldo no es válido.');
    }
    setPendingRestoreBackup(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs">
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
          Ajustes del Sistema & Copias de Seguridad
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Configura los datos de tu financiera y gestiona la exportación/importación automática de tu información.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Formulario de Configuración de la Financiera */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600" />
            Información de la Empresa
          </h3>

          <form onSubmit={handleSettingsSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Nombre Comercial de la Financiera
              </label>
              <input
                type="text"
                value={formData.companyName}
                onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Teléfono de Contacto
                </label>
                <input
                  type="text"
                  value={formData.companyPhone}
                  onChange={(e) => setFormData({ ...formData, companyPhone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Símbolo de Moneda
                </label>
                <input
                  type="text"
                  value={formData.currencySymbol}
                  onChange={(e) => setFormData({ ...formData, currencySymbol: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-black text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Dirección Comercial
              </label>
              <input
                type="text"
                value={formData.companyAddress}
                onChange={(e) => setFormData({ ...formData, companyAddress: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 font-semibold text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Selección de Tema de Interfaz (Modo Claro / Oscuro / Sistema) */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2">
              <label className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-indigo-500" />
                Apariencia del Sistema (Modo Claro / Oscuro)
              </label>
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...formData, theme: 'light' as const };
                    setFormData(updated);
                    onSaveSettings(updated);
                  }}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-xs font-extrabold ${
                    formData.theme === 'light'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  <span>Modo Claro</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...formData, theme: 'dark' as const };
                    setFormData(updated);
                    onSaveSettings(updated);
                  }}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-xs font-extrabold ${
                    formData.theme === 'dark'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  <span>Modo Oscuro</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...formData, theme: 'system' as const };
                    setFormData(updated);
                    onSaveSettings(updated);
                  }}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-xs font-extrabold ${
                    formData.theme === 'system'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Laptop className="w-4 h-4" />
                  <span>Automático</span>
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2">
              <label className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-rose-500" />
                PIN / Contraseña de Seguridad (Autorizar Eliminación)
              </label>
              <input
                type="text"
                value={formData.securityPin || '1234'}
                onChange={(e) => setFormData({ ...formData, securityPin: e.target.value })}
                placeholder="Ej. 1234 o MI_PASSWORD"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <p className="text-[11px] text-slate-500 font-medium">
                Este PIN se solicitará obligatoriamente cada vez que desees eliminar un préstamo o cliente.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-between">
              {savedSuccess && (
                <span className="text-xs font-bold text-emerald-600 animate-pulse">
                  ✓ Configuración guardada correctamente
                </span>
              )}
              <button
                type="submit"
                className="ml-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all"
              >
                Guardar Cambios
              </button>
            </div>
          </form>
        </div>

        {/* Panel de Respaldos de Seguridad */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-600" />
            Copia de Seguridad y Exportación
          </h3>

          <div className="space-y-3">
            
            {/* Descargar Respaldo JSON */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">
                  Exportar Respaldo Completo (JSON)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Descarga un archivo seguro con todos tus clientes, préstamos y pagos.
                </p>
              </div>
              <button
                onClick={() => {
                  const backup = {
                    version: '2.0.0',
                    exportDate: new Date().toISOString(),
                    settings,
                    clients: JSON.parse(localStorage.getItem('prestamospro_clients_v2') || '[]'),
                    loans,
                    payments: JSON.parse(localStorage.getItem('prestamospro_payments_v2') || '[]')
                  };
                  downloadJsonBackup(backup);
                }}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-2xs transition-colors shrink-0 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar JSON</span>
              </button>
            </div>

            {/* Importar Respaldo JSON */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">
                  Restaurar Copia de Seguridad
                </h4>
                <p className="text-[11px] text-slate-500">
                  Carga un archivo de respaldo guardado previamente para recuperar datos.
                </p>
              </div>
              <label className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-2xs transition-colors shrink-0 cursor-pointer flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>Cargar Copia</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </label>
            </div>

            {/* Exportar Excel / CSV */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">
                  Exportar Reporte a Excel (CSV)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Descarga el reporte de cartera en hoja de cálculo compatible con Excel.
                </p>
              </div>
              <button
                onClick={() => exportLoansToCsv(loans, settings)}
                className="px-3.5 py-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white font-bold text-xs rounded-xl shadow-2xs transition-colors shrink-0 flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Excel CSV</span>
              </button>
            </div>

            {/* Reiniciar a Datos Demo */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400 font-semibold">
                ¿Deseas restaurar la información inicial de prueba?
              </span>
              <button
                onClick={() => setIsResetPinOpen(true)}
                className="px-3.5 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 font-bold text-xs rounded-xl border border-rose-200 dark:border-rose-900/60 transition-colors flex items-center gap-1.5 shadow-2xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reiniciar Demo</span>
              </button>
            </div>

          </div>
        </div>

      </div>

      {/* Modal de PIN para Reiniciar el Sistema */}
      {isResetPinOpen && (
        <PinVerificationModal
          isOpen={isResetPinOpen}
          settings={settings}
          actionType="reset"
          title="Autorizar Reinicio del Sistema"
          description="Por seguridad, ingrese su PIN de Administrador para confirmar el reinicio y restablecer la información de prueba inicial."
          confirmButtonText="Confirmar Reinicio"
          onSuccess={() => {
            onResetDemo();
            setIsResetPinOpen(false);
          }}
          onClose={() => setIsResetPinOpen(false)}
        />
      )}

      {/* Modal de PIN para Restaurar Copia de Seguridad */}
      {isRestorePinOpen && (
        <PinVerificationModal
          isOpen={isRestorePinOpen}
          settings={settings}
          actionType="reset"
          title="Autorizar Carga de Respaldo"
          description="Atención: Esta acción reemplazará los datos actuales por la copia seleccionada. Ingrese su PIN de seguridad para continuar."
          confirmButtonText="Restaurar Datos"
          onSuccess={() => {
            handleConfirmRestore();
            setIsRestorePinOpen(false);
          }}
          onClose={() => {
            setIsRestorePinOpen(false);
            setPendingRestoreBackup(null);
          }}
        />
      )}

      {/* Modal de PIN para Guardar Configuración de la Empresa */}
      {isSettingsPinOpen && (
        <PinVerificationModal
          isOpen={isSettingsPinOpen}
          settings={settings}
          actionType="edit"
          title="Autorizar Cambios de Configuración"
          description="Ingrese su PIN de Administrador para autorizar la actualización de los datos comerciales y de seguridad."
          confirmButtonText="Guardar Configuración"
          onSuccess={() => {
            handleConfirmSaveSettings();
            setIsSettingsPinOpen(false);
          }}
          onClose={() => setIsSettingsPinOpen(false)}
        />
      )}

    </div>
  );
};

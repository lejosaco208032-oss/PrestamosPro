import React, { useState } from 'react';
import { Lock, X, Eye, EyeOff, ShieldAlert, CheckCircle2, KeyRound } from 'lucide-react';
import { SystemSettings } from '../types';

interface PinVerificationModalProps {
  isOpen: boolean;
  title?: string;
  description?: string;
  settings: SystemSettings;
  actionType?: 'delete' | 'edit' | 'reset';
  confirmButtonText?: string;
  onSuccess: () => void;
  onClose: () => void;
}

export const PinVerificationModal: React.FC<PinVerificationModalProps> = ({
  isOpen,
  title = 'Autorizar Operación',
  description = 'Por seguridad, ingrese la Contraseña o PIN de Administrador para confirmar esta acción.',
  settings,
  actionType = 'delete',
  confirmButtonText,
  onSuccess,
  onClose
}) => {
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const expectedPin = settings.securityPin || '1234';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (pinInput.trim() === expectedPin.trim()) {
      onSuccess();
      onClose();
      setPinInput('');
    } else {
      setErrorMsg('PIN o Contraseña incorrecta. Acceso denegado.');
    }
  };

  const buttonColorClass = 
    actionType === 'edit' ? 'bg-indigo-600 hover:bg-indigo-700' :
    actionType === 'reset' ? 'bg-amber-600 hover:bg-amber-700' :
    'bg-rose-600 hover:bg-rose-700';

  const iconColorClass = 
    actionType === 'edit' ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-600 dark:text-indigo-400' :
    actionType === 'reset' ? 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400' :
    'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400';

  const defaultBtnText = 
    confirmButtonText || (
      actionType === 'edit' ? 'Autorizar Edición' :
      actionType === 'reset' ? 'Autorizar Reinicio' :
      'Autorizar Eliminación'
    );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
        
        {/* Header Icon */}
        <div className="flex items-center justify-between">
          <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${iconColorClass}`}>
            <Lock className="w-6 h-6" />
          </div>
          <button
            onClick={() => {
              setPinInput('');
              setErrorMsg('');
              onClose();
            }}
            className="w-8 h-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Text Body */}
        <div className="space-y-1.5">
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-indigo-500" />
            {title}
          </h3>
          <p className="text-xs text-slate-500 font-medium leading-relaxed">
            {description}
          </p>
        </div>

        {/* Form Input PIN */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
              PIN / Contraseña de Seguridad
            </label>
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                autoFocus
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="Ingrese PIN (Predeterminado: 1234)"
                className="w-full pl-4 pr-11 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errorMsg ? (
              <p className="text-xs font-extrabold text-rose-600 dark:text-rose-400 mt-2 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </p>
            ) : (
              <p className="text-[11px] text-slate-400 mt-1.5">
                * El PIN por defecto es <strong className="text-slate-600 dark:text-slate-300 font-mono">1234</strong>. Puedes modificarlo en la sección de Ajustes.
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setPinInput('');
                setErrorMsg('');
                onClose();
              }}
              className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`flex-1 py-3 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 ${buttonColorClass}`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{defaultBtnText}</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

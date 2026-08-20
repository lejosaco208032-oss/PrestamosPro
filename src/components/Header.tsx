import React, { useState } from 'react';
import { 
  Building2, 
  LayoutDashboard, 
  Users, 
  Banknote, 
  Calculator, 
  CalendarClock, 
  Settings, 
  Plus, 
  Sun, 
  Moon, 
  Laptop,
  Bell, 
  Menu, 
  X,
  AlertCircle
} from 'lucide-react';
import { SystemSettings, Loan } from '../types';

interface HeaderProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  settings: SystemSettings;
  onToggleTheme: () => void;
  onOpenNewLoanModal: () => void;
  onOpenCollectionAssistant?: () => void;
  overdueLoans: Loan[];
  todayDueLoans: Loan[];
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  settings,
  onToggleTheme,
  onOpenNewLoanModal,
  onOpenCollectionAssistant,
  overdueLoans,
  todayDueLoans
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const totalNotifications = overdueLoans.length + todayDueLoans.length;

  const navItems = [
    { id: 'dashboard', label: 'Inicio', icon: LayoutDashboard },
    { id: 'clients', label: 'Clientes', icon: Users },
    { id: 'loans', label: 'Préstamos', icon: Banknote },
    { id: 'calculator', label: 'Simulador', icon: Calculator },
    { id: 'duetoday', label: 'Cobros Hoy', icon: CalendarClock, badge: todayDueLoans.length > 0 ? todayDueLoans.length : undefined },
    { id: 'settings', label: 'Respaldo', icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setCurrentTab('dashboard')}
              className="flex items-center gap-3 text-left focus:outline-none group"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <span className="font-extrabold text-lg tracking-tight text-slate-900 dark:text-white block leading-tight">
                  {settings.companyName || 'PrestamosPro'}
                </span>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                  Gestión Financiera
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden lg:flex items-center gap-1 py-1 shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentTab(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap relative shrink-0 ${
                    isActive
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Actions Bar */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            
            {/* Quick New Loan Button */}
            <button
              onClick={onOpenNewLoanModal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold shadow-md shadow-indigo-500/20 active:scale-95 transition-all shrink-0"
              title="Nuevo Préstamo"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden md:inline whitespace-nowrap">Nuevo Préstamo</span>
            </button>

            {/* Notifications Dropdown */}
            <div className="relative shrink-0">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center relative transition-colors"
                title="Notificaciones de cobro"
              >
                <Bell className="w-4 h-4" />
                {totalNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900 animate-pulse">
                    {totalNotifications}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-4 z-50">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-500" />
                      Alertas de Cobranza
                    </h4>
                    <span className="text-xs font-bold text-slate-400">
                      {totalNotifications} pendientes
                    </span>
                  </div>

                  <div className="max-h-64 overflow-y-auto my-2 space-y-2">
                    {overdueLoans.length === 0 && todayDueLoans.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6">
                        ¡Al día! No hay cuotas vencidas ni por vencer hoy.
                      </p>
                    ) : (
                      <>
                        {overdueLoans.map(loan => (
                          <div 
                            key={`notif-overdue-${loan.id}`}
                            onClick={() => {
                              setCurrentTab('loans');
                              setNotificationsOpen(false);
                            }}
                            className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 cursor-pointer hover:opacity-90 transition-opacity"
                          >
                            <div className="flex justify-between items-start">
                              <span className="font-bold text-xs text-rose-700 dark:text-rose-300">
                                {loan.clientName}
                              </span>
                              <span className="text-[10px] uppercase font-black px-1.5 py-0.5 rounded bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-200">
                                Vencido
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-600 dark:text-slate-400 block mt-1">
                              Préstamo #{loan.id.slice(-6)} | Tel: {loan.clientPhone}
                            </span>
                          </div>
                        ))}

                        {todayDueLoans.map(loan => (
                          <div 
                            key={`notif-today-${loan.id}`}
                            onClick={() => {
                              setCurrentTab('duetoday');
                              setNotificationsOpen(false);
                            }}
                            className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 cursor-pointer hover:opacity-90 transition-opacity"
                          >
                            <div className="flex justify-between items-start">
                              <span className="font-bold text-xs text-amber-700 dark:text-amber-300">
                                {loan.clientName}
                              </span>
                              <span className="text-[10px] uppercase font-black px-1.5 py-0.5 rounded bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200">
                                Vence Hoy
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-600 dark:text-slate-400 block mt-1">
                              Cuota programa para el día de hoy
                            </span>
                          </div>
                        ))}
                      </>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      if (onOpenCollectionAssistant) {
                        onOpenCollectionAssistant();
                      } else {
                        setCurrentTab('duetoday');
                      }
                      setNotificationsOpen(false);
                    }}
                    className="w-full text-center text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline pt-2 border-t border-slate-100 dark:border-slate-800 block"
                  >
                    Ver Asistente de Cobranza Completo
                  </button>
                </div>
              )}
            </div>

            {/* Dark / Light / System Mode Toggle */}
            <button
              onClick={onToggleTheme}
              className="px-3 h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors text-xs font-bold shrink-0"
              title={`Modo actual: ${settings.theme === 'dark' ? 'Oscuro' : settings.theme === 'system' ? 'Sistema' : 'Claro'}. Haz clic para cambiar.`}
            >
              {settings.theme === 'dark' ? (
                <>
                  <Moon className="w-4 h-4 text-indigo-400" />
                  <span className="hidden lg:inline text-[11px]">Oscuro</span>
                </>
              ) : settings.theme === 'system' ? (
                <>
                  <Laptop className="w-4 h-4 text-violet-500" />
                  <span className="hidden lg:inline text-[11px]">Sistema</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span className="hidden lg:inline text-[11px]">Claro</span>
                </>
              )}
            </button>

            {/* Mobile & Tablet Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0"
              title="Menú Principal"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

          </div>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-3 pb-5 space-y-2 shadow-xl">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold ${
                  isActive
                    ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-black bg-amber-500 text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-2">
            <button
              onClick={() => {
                onOpenNewLoanModal();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-bold shadow-md"
            >
              <Plus className="w-5 h-5" />
              <span>Nuevo Préstamo</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

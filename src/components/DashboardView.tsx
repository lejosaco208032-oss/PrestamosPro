import React, { useState } from 'react';
import { 
  DollarSign, 
  TrendingUp, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Users, 
  ArrowUpRight, 
  Calendar,
  PlusCircle,
  FileSpreadsheet,
  ShieldAlert,
  MessageSquare,
  CheckCircle,
  Search,
  X,
  Filter,
  History
} from 'lucide-react';
import { Loan, SystemSettings } from '../types';
import { formatCurrency, formatDate, getLoanTypeInfo, getCollectionAssistantStats, generateWhatsAppMessage, cleanPhoneNumber } from '../utils/loanMath';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

interface DashboardViewProps {
  loans: Loan[];
  settings: SystemSettings;
  onNavigateTab: (tab: string) => void;
  onOpenNewLoanModal: () => void;
  onOpenLoanDetail: (loan: Loan) => void;
  onOpenCollectionAssistant?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  loans,
  settings,
  onNavigateTab,
  onOpenNewLoanModal,
  onOpenLoanDetail,
  onOpenCollectionAssistant
}) => {
  const curr = settings.currencySymbol || '$';
  const stats = getCollectionAssistantStats(loans);

  // Estados de Búsqueda y Filtro para Préstamos en el Dashboard
  const [dashSearchTerm, setDashSearchTerm] = useState('');
  const [dashStatusFilter, setDashStatusFilter] = useState<string>('TODOS');

  // Filtrado dinámico de préstamos en el Dashboard
  const matchingDashboardLoans = loans.filter(l => {
    const query = dashSearchTerm.trim().toLowerCase();
    const matchesSearch = 
      query === '' ||
      l.clientName.toLowerCase().includes(query) ||
      l.clientDoc.toLowerCase().includes(query) ||
      l.id.toLowerCase().includes(query);

    const matchesStatus = 
      dashStatusFilter === 'TODOS' ||
      (dashStatusFilter === 'ACTIVO' && l.status === 'ACTIVO') ||
      (dashStatusFilter === 'MORA' && l.status === 'MORA') ||
      (dashStatusFilter === 'COMPLETADO' && l.status === 'COMPLETADO');

    return matchesSearch && matchesStatus;
  });

  // Métricas Financieras
  let totalLent = 0;
  let totalCollected = 0;
  let totalExpectedInterest = 0;
  let totalPendingBalance = 0;
  let activeLoansCount = 0;
  let overdueLoansCount = 0;

  const todayStr = new Date().toISOString().split('T')[0];
  let todayDueCount = 0;

  loans.forEach(loan => {
    totalLent += loan.amount;
    
    if (loan.status === 'ACTIVO' || loan.status === 'MORA') {
      activeLoansCount++;
    }
    if (loan.status === 'MORA') {
      overdueLoansCount++;
    }

    loan.schedule.forEach(item => {
      totalExpectedInterest += item.interestAmount;
      totalCollected += item.paidAmount;
      
      const pending = Math.max(0, item.paymentAmount - item.paidAmount);
      totalPendingBalance += pending;

      if (item.dueDate === todayStr && item.status !== 'PAGADO') {
        todayDueCount++;
      }
    });
  });

  // Datos para el gráfico de cobros acumulados
  const chartData = [
    { name: 'Ene', Prestad: totalLent * 0.4, Cobrado: totalCollected * 0.3 },
    { name: 'Feb', Prestad: totalLent * 0.55, Cobrado: totalCollected * 0.45 },
    { name: 'Mar', Prestad: totalLent * 0.7, Cobrado: totalCollected * 0.6 },
    { name: 'Abr', Prestad: totalLent * 0.85, Cobrado: totalCollected * 0.75 },
    { name: 'May', Prestad: totalLent * 0.95, Cobrado: totalCollected * 0.9 },
    { name: 'Jun', Prestad: totalLent, Cobrado: totalCollected }
  ];

  return (
    <div className="space-y-6">
      
      {/* Banner Asistente Inteligente de Cobranza & Monitoreo */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                Asistente Inteligente de Cobranza & Monitoreo Diario
              </h3>
              <p className="text-xs text-slate-500">
                Supervisión automática de cuotas y estado de cartera en tiempo real
              </p>
            </div>
          </div>

          {onOpenCollectionAssistant && (
            <button
              onClick={onOpenCollectionAssistant}
              className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Abrir Monitoreo Completo</span>
            </button>
          )}
        </div>

        {/* Bloque de Contadores requeridos */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          
          <div 
            onClick={() => onNavigateTab('duetoday')}
            className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <div className="flex justify-between items-center">
              <span className="font-extrabold text-xs text-rose-700 dark:text-rose-300 uppercase tracking-wider">
                🔴 Clientes Vencidos
              </span>
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            </div>
            <span className="text-2xl font-black text-rose-700 dark:text-rose-300 mt-1 block">
              🔴 {stats.overdueClientsCount}
            </span>
          </div>

          <div 
            onClick={() => onNavigateTab('duetoday')}
            className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <div className="flex justify-between items-center">
              <span className="font-extrabold text-xs text-amber-700 dark:text-amber-300 uppercase tracking-wider">
                🟡 Próximos a Vencer
              </span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <span className="text-2xl font-black text-amber-700 dark:text-amber-300 mt-1 block">
              🟡 {stats.upcomingClientsCount}
            </span>
          </div>

          <div 
            onClick={() => onNavigateTab('loans')}
            className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <div className="flex justify-between items-center">
              <span className="font-extrabold text-xs text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
                🟢 Clientes al Día
              </span>
              <CheckCircle className="w-4 h-4 text-emerald-500" />
            </div>
            <span className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1 block">
              🟢 {stats.onTimeClientsCount}
            </span>
          </div>

        </div>

        {/* Cliente con mayor número de días en mora */}
        {stats.maxOverdueClient && stats.maxOverdueClient.daysOverdue > 0 && (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-rose-950/80 to-slate-900 text-white border border-rose-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-rose-300">
                📌 Cliente con Mayor Días de Mora
              </span>
              <h4 className="text-sm font-black text-white">
                {stats.maxOverdueClient.clientName} ({stats.maxOverdueClient.daysOverdue} días de mora)
              </h4>
              <p className="text-xs text-rose-200">
                Cuota #{stats.maxOverdueClient.installmentNumber} | Saldo: <strong className="text-white">{formatCurrency(stats.maxOverdueClient.pendingBalance, curr)}</strong>
              </p>
            </div>

            <button
              onClick={() => {
                const foundLoan = loans.find(l => l.id === stats.maxOverdueClient!.loanId);
                if (foundLoan) {
                  const msg = generateWhatsAppMessage(
                    foundLoan.clientName,
                    foundLoan.id,
                    settings.companyName,
                    'OVERDUE',
                    {
                      amount: stats.maxOverdueClient!.pendingBalance,
                      currency: curr,
                      dueDate: stats.maxOverdueClient!.dueDate,
                      daysOverdue: stats.maxOverdueClient!.daysOverdue
                    }
                  );
                  const cleanPhone = cleanPhoneNumber(foundLoan.clientPhone);
                  window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
                }
              }}
              className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-1.5 shrink-0 w-full sm:w-auto"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Cobrar por WhatsApp</span>
            </button>
          </div>
        )}
      </div>

      {/* Banner de alerta de cobros de hoy */}
      {todayDueCount > 0 && (
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-rose-500/10 border border-amber-300 dark:border-amber-700/50 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/30">
              <Calendar className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                ¡Tienes {todayDueCount} {todayDueCount === 1 ? 'cuota' : 'cuotas'} por cobrar el día de hoy!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Abre la hoja de cobros para enviar recordatorios por WhatsApp y registrar pagos en 1-clic.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('duetoday')}
            className="w-full sm:w-auto px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-md transition-all shrink-0 text-center"
          >
            Ver Hoja de Cobros
          </button>
        </div>
      )}

      {/* Grid de Tarjetas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Prestado */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-md hover:shadow-xl transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Total Prestado
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {formatCurrency(totalLent, curr)}
            </span>
            <span className="block text-xs font-semibold text-slate-500 mt-1">
              En {loans.length} préstamos registrados
            </span>
          </div>
        </div>

        {/* Total Cobrado */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-md hover:shadow-xl transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Total Recaudado
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
              {formatCurrency(totalCollected, curr)}
            </span>
            <span className="block text-xs font-semibold text-slate-500 mt-1">
              Pagos procesados
            </span>
          </div>
        </div>

        {/* Saldo Pendiente */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-md hover:shadow-xl transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Saldo Pendiente
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 tracking-tight">
              {formatCurrency(totalPendingBalance, curr)}
            </span>
            <span className="block text-xs font-semibold text-slate-500 mt-1">
              Por cobrar en cartera
            </span>
          </div>
        </div>

        {/* Préstamos en Mora */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-md hover:shadow-xl transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Préstamos en Mora
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 tracking-tight">
              {overdueLoansCount}
            </span>
            <span className="block text-xs font-semibold text-slate-500 mt-1">
              Requieren seguimiento urgente
            </span>
          </div>
        </div>

      </div>

      {/* Gráfico y Acciones Rápidas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Gráfico Recharts */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                Rendimiento de Cartera
              </h3>
              <p className="text-xs text-slate-500">
                Comparativa entre capital prestado y cobrado
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-indigo-600">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span> Prestado
              </span>
              <span className="flex items-center gap-1.5 text-emerald-500">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Cobrado
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPrestad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCobrado" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip />
                <Area type="monotone" dataKey="Prestad" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#colorPrestad)" />
                <Area type="monotone" dataKey="Cobrado" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorCobrado)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Panel Lateral de Accesos Rápidos */}
        <div className="space-y-4">
          
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-2xl p-5 shadow-md flex flex-col justify-between relative overflow-hidden">
            <div className="relative z-10 space-y-3">
              <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/30 text-indigo-200 border border-indigo-400/20">
                PrestamosPro
              </span>
              <h3 className="text-lg font-black leading-snug">
                Creación Inmediata de Préstamos
              </h3>
              <p className="text-xs text-slate-300">
                Registra un nuevo crédito con tabla de amortización automatizada en menos de 30 segundos.
              </p>
              <button
                onClick={onOpenNewLoanModal}
                className="w-full mt-2 py-3 bg-white hover:bg-slate-100 text-indigo-950 font-extrabold text-xs rounded-xl shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2"
              >
                <PlusCircle className="w-4 h-4 text-indigo-600" />
                Crear Préstamo Ahora
              </button>
            </div>
          </div>

          {/* Tarjeta Resumen Clientes */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="font-extrabold text-xs text-slate-400 uppercase tracking-wider">
                Resumen de Clientes
              </span>
              <button 
                onClick={() => onNavigateTab('clients')}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                Ver todos <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <span className="text-2xl font-black text-slate-900 dark:text-white">
                  {new Set(loans.map(l => l.clientId)).size} Clientes
                </span>
                <span className="block text-xs font-medium text-slate-500">
                  Con préstamos registrados
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Sección de Préstamos Activos, Recientes y Antiguos Pagados con Buscador */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-md space-y-5">
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-black text-lg text-slate-900 dark:text-white flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Préstamos Activos y Historial por Persona
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Busca el nombre o documento de una persona específica para ver todos sus préstamos (activos, en mora o pagados antiguos).
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('loans')}
            className="text-xs font-black text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
          >
            Ver todos los Préstamos ({loans.length}) →
          </button>
        </div>

        {/* Buscador de Persona / Préstamo y Filtro de Estado */}
        <div className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={dashSearchTerm}
              onChange={(e) => setDashSearchTerm(e.target.value)}
              placeholder="Buscar cliente por nombre, cédula/DNI o código de préstamo..."
              className="w-full pl-11 pr-10 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner"
            />
            {dashSearchTerm && (
              <button
                onClick={() => setDashSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full"
                title="Limpiar Búsqueda"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filtro rápido de estado */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
            {[
              { id: 'TODOS', label: 'Todos' },
              { id: 'ACTIVO', label: '🟢 Activos' },
              { id: 'MORA', label: '🔴 En Mora' },
              { id: 'COMPLETADO', label: '🔵 Pagados / Antiguos' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setDashStatusFilter(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-all ${
                  dashStatusFilter === tab.id
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Banner de Estado de Búsqueda de Persona */}
        {dashSearchTerm.trim() !== '' && (
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-900/80 rounded-2xl flex items-center justify-between gap-3 text-xs">
            <span className="font-extrabold text-indigo-900 dark:text-indigo-200">
              📌 Historial de Préstamos para: <strong className="underline text-indigo-700 dark:text-indigo-300">"{dashSearchTerm}"</strong> ({matchingDashboardLoans.length} encontradas)
            </span>
            <button
              onClick={() => setDashSearchTerm('')}
              className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Mostrar préstamos recientes
            </button>
          </div>
        )}

        {/* Grid de Tarjetas de Préstamos con Scroll Interno */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[480px] overflow-y-auto pr-1 sm:pr-2 scrollbar-thin">
          {(dashSearchTerm.trim() !== '' ? matchingDashboardLoans : matchingDashboardLoans.slice(0, 9)).map(loan => {
            const typeInfo = getLoanTypeInfo(loan.loanType);
            const paidCuotas = loan.schedule.filter(s => s.status === 'PAGADO').length;
            const progress = Math.round((paidCuotas / loan.term) * 100);

            return (
              <div
                key={loan.id}
                onClick={() => onOpenLoanDetail(loan)}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-all cursor-pointer space-y-3 shadow-sm hover:shadow-xl hover:-translate-y-0.5 group min-w-0"
              >
                <div className="flex justify-between items-start gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold mb-1 ${typeInfo.colorClass}`}>
                      {typeInfo.label}
                    </span>
                    <h4 className="font-black text-sm text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                      {loan.clientName}
                    </h4>
                    <span className="text-xs text-slate-400 block font-mono truncate">
                      #{loan.id.slice(-6)} | {loan.clientDoc}
                    </span>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                    loan.status === 'ACTIVO' ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800' :
                    loan.status === 'MORA' ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800' :
                    'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  }`}>
                    {loan.status === 'COMPLETADO' ? 'PAGADO' : loan.status}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex justify-between items-end">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Monto Solicitado</span>
                    <span className="text-base font-black text-slate-900 dark:text-white">
                      {formatCurrency(loan.amount, curr)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Progreso Pago</span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {paidCuotas}/{loan.term} cuotas ({progress}%)
                    </span>
                  </div>
                </div>

                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-200/50 dark:border-slate-700/50">
                  <div 
                    className={`h-full rounded-full transition-all duration-300 ${
                      loan.status === 'COMPLETADO' ? 'bg-emerald-500' :
                      loan.status === 'MORA' ? 'bg-rose-500' : 'bg-indigo-600'
                    }`}
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              </div>
            );
          })}

          {matchingDashboardLoans.length === 0 && (
            <div className="col-span-full py-8 text-center bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
              <Search className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                No se encontraron préstamos para "{dashSearchTerm}"
              </p>
              <button
                onClick={() => setDashSearchTerm('')}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Limpiar término de búsqueda
              </button>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

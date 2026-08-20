import React, { useState } from 'react';
import { Users, Search, Plus, Phone, Mail, MapPin, FileText, Trash2, Edit2, ChevronRight, PhoneCall, MessageCircle, CheckSquare, Square } from 'lucide-react';
import { Client, Loan, SystemSettings } from '../types';
import { formatCurrency, formatDate, cleanPhoneNumber } from '../utils/loanMath';
import { EditClientModal } from './EditClientModal';
import { PinVerificationModal } from './PinVerificationModal';
import { ExportToolbar } from './ExportToolbar';
import { exportClientsToPdf, exportClientsToExcel, printClientsReport, exportLoansToPdf } from '../utils/pdfExcelPrintUtils';

interface ClientsViewProps {
  clients: Client[];
  loans: Loan[];
  settings: SystemSettings;
  onOpenNewClientModal: () => void;
  onUpdateClient: (updatedClient: Client) => void;
  onDeleteClient: (clientId: string) => void;
  onDeleteLoan?: (loanId: string) => void;
  onOpenLoanDetail: (loan: Loan) => void;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  loans,
  settings,
  onOpenNewClientModal,
  onUpdateClient,
  onDeleteClient,
  onDeleteLoan,
  onOpenLoanDetail
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);

  // Estado para selección de clientes
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);

  const curr = settings.currencySymbol || '$';

  // Filtrado de clientes
  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.documentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone.includes(searchTerm)
  );

  const selectedClients = clients.filter(c => selectedClientIds.includes(c.id));

  const toggleSelectAll = () => {
    if (selectedClientIds.length === filteredClients.length && filteredClients.length > 0) {
      setSelectedClientIds([]);
    } else {
      setSelectedClientIds(filteredClients.map(c => c.id));
    }
  };

  const toggleSelectClient = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedClientIds.includes(id)) {
      setSelectedClientIds(selectedClientIds.filter(item => item !== id));
    } else {
      setSelectedClientIds([...selectedClientIds, id]);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Bar de Encabezado y Acciones */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Directorio de Clientes
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Gestiona la información personal, historial crediticio y préstamos de cada cliente.
          </p>
        </div>

        <button
          onClick={onOpenNewClientModal}
          className="w-full sm:w-auto px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar Nuevo Cliente</span>
        </button>
      </div>

      {/* Módulo de Exportación e Impresión de Clientes */}
      <ExportToolbar
        totalCount={clients.length}
        filteredCount={filteredClients.length}
        selectedCount={selectedClients.length}
        onExportPdfAll={() => exportClientsToPdf(clients, loans, settings, 'Todos_los_Clientes')}
        onExportPdfFiltered={() => exportClientsToPdf(filteredClients, loans, settings, 'Filtrados')}
        onExportPdfSelected={() => exportClientsToPdf(selectedClients, loans, settings, 'Seleccionados')}
        onExportExcelAll={() => exportClientsToExcel(clients, loans, settings, 'Todos_los_Clientes')}
        onExportExcelFiltered={() => exportClientsToExcel(filteredClients, loans, settings, 'Filtrados')}
        onExportExcelSelected={() => exportClientsToExcel(selectedClients, loans, settings, 'Seleccionados')}
        onPrintAll={() => printClientsReport(clients, loans, settings, 'Todos_los_Clientes')}
        onPrintPreview={() => printClientsReport(selectedClients.length > 0 ? selectedClients : filteredClients, loans, settings, 'Vista_Previa')}
      />

      {/* Buscador y Selección Global */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <button
          onClick={toggleSelectAll}
          className="px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 shrink-0"
          title="Seleccionar o deseleccionar todos los clientes visibles"
        >
          {selectedClientIds.length === filteredClients.length && filteredClients.length > 0 ? (
            <CheckSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          ) : (
            <Square className="w-4 h-4 text-slate-400" />
          )}
          <span>{selectedClientIds.length === filteredClients.length && filteredClients.length > 0 ? 'Deseleccionar Todos' : 'Seleccionar Visibles'}</span>
        </button>

        <div className="relative flex-1">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar cliente por nombre, cédula/documento o teléfono..."
            className="w-full pl-12 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
          />
        </div>
      </div>

      {/* Grid de Tarjetas de Cliente con Scroll Interno para Evitar Crecimiento Excesivo */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[calc(100vh-260px)] min-h-[320px] overflow-y-auto pr-1 sm:pr-2 scrollbar-thin">
        {filteredClients.map(client => {
          const clientLoans = loans.filter(l => l.clientId === client.id);
          const activeLoans = clientLoans.filter(l => l.status === 'ACTIVO' || l.status === 'MORA');
          let totalClientDebt = 0;

          clientLoans.forEach(l => {
            l.schedule.forEach(s => {
              totalClientDebt += Math.max(0, s.paymentAmount - s.paidAmount);
            });
          });

          const isSelected = selectedClientIds.includes(client.id);

          return (
            <div
              key={client.id}
              className={`bg-white dark:bg-slate-900 border rounded-2xl p-4 sm:p-5 shadow-md hover:shadow-xl transition-all flex flex-col justify-between space-y-4 min-w-0 ${
                isSelected
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/20 dark:bg-indigo-950/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="space-y-3 min-w-0">
                <div className="flex justify-between items-start gap-2">
                  <button
                    onClick={(e) => toggleSelectClient(client.id, e)}
                    className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 shrink-0 mt-0.5"
                    title={isSelected ? 'Deseleccionar' : 'Seleccionar este cliente'}
                  >
                    {isSelected ? (
                      <CheckSquare className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white truncate">
                      {client.name}
                    </h3>
                    <span className="text-xs font-semibold text-slate-400 block font-mono mt-0.5 truncate">
                      Doc: {client.documentId}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 shrink-0">
                    {clientLoans.length} Préstamos
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{client.phone}</span>
                  </div>
                  {client.email && (
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{client.email}</span>
                    </div>
                  )}
                  {client.address && (
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{client.address}</span>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800/80 flex justify-between items-center shadow-2xs gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase block truncate">Deuda Activa</span>
                    <span className="text-sm font-black text-slate-900 dark:text-white truncate block">
                      {formatCurrency(totalClientDebt, curr)}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Préstamos Activos</span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {activeLoans.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Botones de acción organizados con flex-wrap */}
              <div className="flex items-center gap-1.5 pt-3 border-t border-slate-100 dark:border-slate-800 flex-wrap">
                <a
                  href={`https://wa.me/${cleanPhoneNumber(client.phone)}?text=${encodeURIComponent(`Hola ${client.name}, le saludamos de ${settings.companyName || 'nuestra empresa'}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-2 text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-xl transition-all flex items-center justify-center gap-1 text-xs font-black shadow-xs shrink-0"
                  title={`Abrir WhatsApp para hablar con ${client.name} (${client.phone})`}
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>

                <a
                  href={`tel:${cleanPhoneNumber(client.phone)}`}
                  className="p-2 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-xl transition-colors flex items-center justify-center shrink-0"
                  title={`Llamar a ${client.name} (${client.phone})`}
                >
                  <PhoneCall className="w-4 h-4" />
                </a>

                <button
                  onClick={() => setEditingClient(client)}
                  className="p-2 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-xl transition-colors flex items-center justify-center shrink-0"
                  title="Editar datos del cliente"
                >
                  <Edit2 className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setSelectedClient(client)}
                  className="flex-1 min-w-[90px] py-2 px-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-extrabold rounded-xl transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Historial</span>
                </button>

                <button
                  onClick={() => setClientToDelete(client)}
                  className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-colors shrink-0"
                  title="Eliminar cliente"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}

        {filteredClients.length === 0 && (
          <div className="col-span-full py-12 text-center bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
            <Users className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-200">
              No se encontraron clientes registrados
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {searchTerm ? `Sin resultados para "${searchTerm}"` : 'Empieza registrando tu primer cliente con el botón superior.'}
            </p>
          </div>
        )}
      </div>

      {/* Modal de Confirmación de Eliminación */}
      {clientToDelete && !isPinModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                ¿Eliminar cliente {clientToDelete.name}?
              </h3>
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                Vas a eliminar a <strong className="text-slate-900 dark:text-white">{clientToDelete.name}</strong> ({clientToDelete.documentId}). Esta acción borrará al cliente y todos sus préstamos asociados.
              </p>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setClientToDelete(null)}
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

      {/* Modal de Verificación de PIN de Seguridad */}
      {clientToDelete && isPinModalOpen && (
        <PinVerificationModal
          isOpen={isPinModalOpen}
          settings={settings}
          title={`Autorizar Eliminación de Cliente: ${clientToDelete.name}`}
          description={`Ingrese su PIN de Administrador para confirmar la eliminación permanente del cliente y sus préstamos asociados.`}
          onSuccess={() => {
            onDeleteClient(clientToDelete.id);
            setClientToDelete(null);
            setIsPinModalOpen(false);
          }}
          onClose={() => {
            setIsPinModalOpen(false);
            setClientToDelete(null);
          }}
        />
      )}

      {/* Modal de Editar Cliente */}
      {editingClient && (
        <EditClientModal
          client={editingClient}
          settings={settings}
          onClose={() => setEditingClient(null)}
          onUpdateClient={onUpdateClient}
        />
      )}

      {/* Modal / Drawer de detalle de historial de cliente */}
      {selectedClient && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <div>
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                  Historial del Cliente
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedClient.name} | Doc: {selectedClient.documentId} | Tel: {selectedClient.phone}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`https://wa.me/${cleanPhoneNumber(selectedClient.phone)}?text=${encodeURIComponent(`Hola ${selectedClient.name}, le saludamos de ${settings.companyName || 'nuestra empresa'}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-xs"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Hablar por WhatsApp</span>
                </a>
                <button
                  onClick={() => setSelectedClient(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white font-bold rounded-lg"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-400">
                Préstamos Asociados ({loans.filter(l => l.clientId === selectedClient.id).length})
              </h4>

              {loans.filter(l => l.clientId === selectedClient.id).length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Este cliente no tiene préstamos asignados.
                </p>
              ) : (
                <div className="space-y-3">
                  {loans.filter(l => l.clientId === selectedClient.id).map(loan => (
                    <div
                      key={loan.id}
                      onClick={() => {
                        setSelectedClient(null);
                        onOpenLoanDetail(loan);
                      }}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500 bg-slate-50 dark:bg-slate-800/50 cursor-pointer flex justify-between items-center transition-all"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-sm text-slate-900 dark:text-white">
                            {formatCurrency(loan.amount, curr)}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">
                            ({loan.term} cuotas {loan.paymentFrequency.toLowerCase()})
                          </span>
                        </div>
                        <span className="text-xs text-slate-400 block">
                          Fecha inicio: {formatDate(loan.startDate)} | Status: {loan.status}
                        </span>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-right">
              <button
                onClick={() => setSelectedClient(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

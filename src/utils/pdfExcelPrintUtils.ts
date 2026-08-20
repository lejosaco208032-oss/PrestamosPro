import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Loan, Client, SystemSettings } from '../types';
import { formatCurrency, formatDate, getLoanTypeInfo, getCalculationMethodInfo } from './loanMath';

// ==========================================
// CÁLCULOS DE TOTALES Y ESTADÍSTICAS
// ==========================================

export interface LoanTotals {
  totalRecords: number;
  totalClientsCount: number;
  totalPrincipal: number;
  totalPaid: number;
  totalPending: number;
  byStatus: {
    ACTIVO: number;
    MORA: number;
    COMPLETADO: number;
    CANCELADO: number;
  };
  byType: Record<string, { count: number; totalAmount: number }>;
}

export function calculateLoanTotals(loans: Loan[]): LoanTotals {
  const uniqueClients = new Set(loans.map(l => l.clientId || l.clientDoc));
  
  let totalPrincipal = 0;
  let totalPaid = 0;
  let totalPending = 0;

  const byStatus = {
    ACTIVO: 0,
    MORA: 0,
    COMPLETADO: 0,
    CANCELADO: 0,
  };

  const byType: Record<string, { count: number; totalAmount: number }> = {};

  loans.forEach(loan => {
    totalPrincipal += Number(loan.amount) || 0;
    
    // Calcular pagado y pendiente desde el schedule
    let loanPaid = 0;
    let loanPending = 0;

    loan.schedule.forEach(item => {
      loanPaid += Number(item.paidAmount) || 0;
      if (item.status !== 'PAGADO') {
        loanPending += (Number(item.paymentAmount) - Number(item.paidAmount));
      }
    });

    totalPaid += loanPaid;
    totalPending += Math.max(0, loanPending);

    // Conteo por estado
    if (loan.status in byStatus) {
      byStatus[loan.status as keyof typeof byStatus]++;
    }

    // Conteo por tipo
    const typeKey = loan.loanType || 'PERSONAL';
    if (!byType[typeKey]) {
      byType[typeKey] = { count: 0, totalAmount: 0 };
    }
    byType[typeKey].count++;
    byType[typeKey].totalAmount += Number(loan.amount) || 0;
  });

  return {
    totalRecords: loans.length,
    totalClientsCount: uniqueClients.size,
    totalPrincipal,
    totalPaid,
    totalPending,
    byStatus,
    byType,
  };
}

export interface ClientTotals {
  totalClients: number;
  totalLoans: number;
  totalActiveDebt: number;
}

export function calculateClientTotals(clients: Client[], loans: Loan[]): ClientTotals {
  let totalActiveDebt = 0;
  let totalLoans = 0;

  clients.forEach(client => {
    const clientLoans = loans.filter(l => l.clientId === client.id || l.clientDoc === client.documentId);
    totalLoans += clientLoans.length;

    clientLoans.filter(l => l.status === 'ACTIVO' || l.status === 'MORA').forEach(loan => {
      loan.schedule.forEach(s => {
        if (s.status !== 'PAGADO') {
          totalActiveDebt += Math.max(0, s.paymentAmount - s.paidAmount);
        }
      });
    });
  });

  return {
    totalClients: clients.length,
    totalLoans,
    totalActiveDebt,
  };
}

// ==========================================
// GENERACIÓN DE REPORTES PDF (jsPDF + autoTable)
// ==========================================

export function exportLoansToPdf(
  loans: Loan[],
  settings: SystemSettings,
  titleSuffix: string = 'Reporte General',
  orientation: 'portrait' | 'landscape' = 'landscape'
) {
  const doc = new jsPDF({
    orientation: orientation === 'landscape' ? 'l' : 'p',
    unit: 'mm',
    format: 'a4',
  });

  const curr = settings.currencySymbol || '$';
  const totals = calculateLoanTotals(loans);
  const now = new Date();
  const dateStr = now.toLocaleDateString('es-ES', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const timeStr = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

  // Encabezado
  doc.setFillColor(79, 70, 229); // Indigo 600
  doc.rect(0, 0, doc.internal.pageSize.width, 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(settings.companyName || 'PrestamosPro', 14, 11);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`REPORTE DE PRÉSTAMOS - ${titleSuffix.toUpperCase()}`, 14, 17);

  doc.setFontSize(8);
  doc.text(`Generado: ${dateStr} ${timeStr} | Usuario: Administrador`, doc.internal.pageSize.width - 14, 11, { align: 'right' });
  doc.text(`Orientación: ${orientation === 'landscape' ? 'Horizontal' : 'Vertical'}`, doc.internal.pageSize.width - 14, 17, { align: 'right' });

  // Resumen / Totales Superior
  let yPos = 28;
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('RESUMEN DE TOTALES', 14, yPos);

  yPos += 4;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, yPos, doc.internal.pageSize.width - 28, 16, 2, 2, 'FD');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  const summaryText = `Registros: ${totals.totalRecords}  |  Clientes: ${totals.totalClientsCount}  |  Monto Total: ${formatCurrency(totals.totalPrincipal, curr)}  |  Total Pagado: ${formatCurrency(totals.totalPaid, curr)}  |  Saldo Pendiente: ${formatCurrency(totals.totalPending, curr)}`;
  doc.text(summaryText, 18, yPos + 6);

  const statusText = `Activos: ${totals.byStatus.ACTIVO}  |  En Mora: ${totals.byStatus.MORA}  |  Completados: ${totals.byStatus.COMPLETADO}  |  Cancelados: ${totals.byStatus.CANCELADO}`;
  doc.text(statusText, 18, yPos + 12);

  // Tabla
  yPos += 22;

  const tableHeaders = ['# ID', 'Cliente', 'Doc / Cédula', 'Tipo', 'Monto Principal', 'Tasa %', 'Cuotas', 'Frecuencia', 'Estado', 'Fecha Inicio'];

  const tableRows = loans.map(l => [
    `#${l.id.slice(-6)}`,
    l.clientName,
    l.clientDoc,
    getLoanTypeInfo(l.loanType).label,
    formatCurrency(l.amount, curr),
    `${l.interestRate}%`,
    l.term,
    l.paymentFrequency,
    l.status,
    formatDate(l.startDate),
  ]);

  autoTable(doc, {
    startY: yPos,
    head: [tableHeaders],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [79, 70, 229],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14, bottom: 20 },
    didDrawPage: (data) => {
      // Pie de página
      const pageCount = (doc as any).internal.getNumberOfPages();
      const currentPage = (doc as any).internal.getCurrentPageInfo().pageNumber;
      
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `PrestamosPro - Documento Oficial de Gestión | Página ${currentPage} de ${pageCount}`,
        doc.internal.pageSize.width / 2,
        doc.internal.pageSize.height - 10,
        { align: 'center' }
      );
    },
  });

  const filename = `PrestamosPro_Reporte_${titleSuffix.replace(/\s+/g, '_')}_${now.toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}

export function exportSingleLoanToPdf(loan: Loan, settings: SystemSettings, orientation: 'portrait' | 'landscape' = 'portrait') {
  const doc = new jsPDF({
    orientation: orientation === 'landscape' ? 'l' : 'p',
    unit: 'mm',
    format: 'a4',
  });

  const curr = settings.currencySymbol || '$';
  const now = new Date();

  // Encabezado
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, doc.internal.pageSize.width, 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(settings.companyName || 'PrestamosPro', 14, 11);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`ESTADO DE CUENTA Y TABLA DE AMORTIZACIÓN`, 14, 17);

  doc.setFontSize(8);
  doc.text(`Préstamo #${loan.id.slice(-6)}`, doc.internal.pageSize.width - 14, 11, { align: 'right' });
  doc.text(`Fecha: ${now.toLocaleDateString('es-ES')}`, doc.internal.pageSize.width - 14, 17, { align: 'right' });

  // Ficha Informativa del Cliente y Préstamo
  let y = 28;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, doc.internal.pageSize.width - 28, 30, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`Cliente: ${loan.clientName}`, 18, y + 7);
  doc.text(`Documento / Cédula: ${loan.clientDoc}`, 18, y + 14);
  doc.text(`Teléfono: ${loan.clientPhone}`, 18, y + 21);

  const rightColX = doc.internal.pageSize.width / 2 + 10;
  doc.text(`Monto Principal: ${formatCurrency(loan.amount, curr)}`, rightColX, y + 7);
  doc.text(`Tasa de Interés: ${loan.interestRate}% | Cuotas: ${loan.term}`, rightColX, y + 14);
  doc.text(`Frecuencia: ${loan.paymentFrequency} | Estado: ${loan.status}`, rightColX, y + 21);

  // Tabla de Amortización
  y += 36;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('CALENDARIO DE CUOTAS Y PAGOS', 14, y);

  y += 4;
  const headers = ['# Cuota', 'Fecha Venc.', 'Cuota Fija', 'Capital', 'Interés', 'Estado', 'Pagado', 'Saldo'];

  const rows = loan.schedule.map(s => [
    `Cuota #${s.installmentNumber}`,
    formatDate(s.dueDate),
    formatCurrency(s.paymentAmount, curr),
    formatCurrency(s.principalAmount, curr),
    formatCurrency(s.interestAmount, curr),
    s.status,
    formatCurrency(s.paidAmount, curr),
    formatCurrency(s.remainingBalance, curr),
  ]);

  autoTable(doc, {
    startY: y,
    head: [headers],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [79, 70, 229],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14, bottom: 20 },
    didDrawPage: (data) => {
      const pageCount = (doc as any).internal.getNumberOfPages();
      const currentPage = (doc as any).internal.getCurrentPageInfo().pageNumber;
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `PrestamosPro - Estado de Cuenta Préstamo #${loan.id.slice(-6)} | Página ${currentPage} de ${pageCount}`,
        doc.internal.pageSize.width / 2,
        doc.internal.pageSize.height - 10,
        { align: 'center' }
      );
    },
  });

  doc.save(`PrestamosPro_Prestamo_${loan.clientName.replace(/\s+/g, '_')}_#${loan.id.slice(-6)}.pdf`);
}

export function exportClientsToPdf(
  clients: Client[],
  loans: Loan[],
  settings: SystemSettings,
  titleSuffix: string = 'Listado General',
  orientation: 'portrait' | 'landscape' = 'portrait'
) {
  const doc = new jsPDF({
    orientation: orientation === 'landscape' ? 'l' : 'p',
    unit: 'mm',
    format: 'a4',
  });

  const curr = settings.currencySymbol || '$';
  const totals = calculateClientTotals(clients, loans);
  const now = new Date();

  // Header
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, doc.internal.pageSize.width, 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(settings.companyName || 'PrestamosPro', 14, 11);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`REPORTE DE CLIENTES - ${titleSuffix.toUpperCase()}`, 14, 17);

  doc.setFontSize(8);
  doc.text(`Fecha: ${now.toLocaleDateString('es-ES')}`, doc.internal.pageSize.width - 14, 11, { align: 'right' });

  // Totales
  let yPos = 28;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, yPos, doc.internal.pageSize.width - 28, 14, 2, 2, 'FD');

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Total Clientes: ${totals.totalClients}  |  Total Préstamos: ${totals.totalLoans}  |  Deuda Activa Total: ${formatCurrency(totals.totalActiveDebt, curr)}`, 18, yPos + 8);

  yPos += 20;

  const tableHeaders = ['Nombre Cliente', 'Cédula / Doc', 'Teléfono', 'Email', 'Préstamos', 'Deuda Activa'];

  const tableRows = clients.map(client => {
    const clientLoans = loans.filter(l => l.clientId === client.id || l.clientDoc === client.documentId);
    let activeDebt = 0;
    clientLoans.filter(l => l.status === 'ACTIVO' || l.status === 'MORA').forEach(l => {
      l.schedule.forEach(s => {
        if (s.status !== 'PAGADO') {
          activeDebt += Math.max(0, s.paymentAmount - s.paidAmount);
        }
      });
    });

    return [
      client.name,
      client.documentId,
      client.phone,
      client.email || 'N/A',
      `${clientLoans.length} Préstamo(s)`,
      formatCurrency(activeDebt, curr),
    ];
  });

  autoTable(doc, {
    startY: yPos,
    head: [tableHeaders],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [79, 70, 229],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14, bottom: 20 },
    didDrawPage: () => {
      const pageCount = (doc as any).internal.getNumberOfPages();
      const currentPage = (doc as any).internal.getCurrentPageInfo().pageNumber;
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `PrestamosPro - Reporte de Clientes | Página ${currentPage} de ${pageCount}`,
        doc.internal.pageSize.width / 2,
        doc.internal.pageSize.height - 10,
        { align: 'center' }
      );
    },
  });

  doc.save(`PrestamosPro_Clientes_${titleSuffix.replace(/\s+/g, '_')}_${now.toISOString().slice(0, 10)}.pdf`);
}


// ==========================================
// GENERACIÓN DE REPORTES EXCEL (xlsx)
// ==========================================

export function exportLoansToExcel(
  loans: Loan[],
  settings: SystemSettings,
  titleSuffix: string = 'Reporte General',
  sheetName: string = 'Préstamos'
) {
  const curr = settings.currencySymbol || '$';
  const totals = calculateLoanTotals(loans);
  const now = new Date();
  const dateStr = now.toLocaleDateString('es-ES');
  const timeStr = now.toLocaleTimeString('es-ES');

  // Construir filas AOA (Array of Arrays)
  const aoaData: any[][] = [
    [settings.companyName || 'PrestamosPro', '', '', '', '', '', '', '', '', ''],
    [`REPORTE DE PRÉSTAMOS - ${titleSuffix.toUpperCase()}`, '', '', '', '', '', '', '', '', ''],
    [`Fecha de Generación: ${dateStr} ${timeStr}`, '', '', 'Usuario: Administrador', '', '', '', '', '', ''],
    [],
    ['--- RESUMEN GENERAL DE TOTALES ---'],
    [`Total Registros: ${totals.totalRecords}`, `Total Clientes: ${totals.totalClientsCount}`, `Monto Principal Total: ${totals.totalPrincipal}`, `Total Pagado: ${totals.totalPaid}`, `Saldo Pendiente Total: ${totals.totalPending}`],
    [`Activos: ${totals.byStatus.ACTIVO}`, `En Mora: ${totals.byStatus.MORA}`, `Completados: ${totals.byStatus.COMPLETADO}`, `Cancelados: ${totals.byStatus.CANCELADO}`],
    [],
    // Encabezados de Tabla
    [
      'ID Préstamo',
      'Nombre Cliente',
      'Cédula / Documento',
      'Teléfono',
      'Tipo Préstamo',
      'Método Cálculo',
      `Monto Principal (${curr})`,
      'Tasa Interés (%)',
      'Cuotas',
      'Frecuencia Pago',
      'Estado',
      'Fecha Inicio',
    ]
  ];

  // Datos
  loans.forEach(l => {
    aoaData.push([
      l.id,
      l.clientName,
      l.clientDoc,
      l.clientPhone,
      getLoanTypeInfo(l.loanType).label,
      getCalculationMethodInfo(l.calculationMethod).shortLabel,
      l.amount,
      l.interestRate,
      l.term,
      l.paymentFrequency,
      l.status,
      l.startDate,
    ]);
  });

  // Fila de Totales Final
  aoaData.push([]);
  aoaData.push([
    'TOTALES GENERALES',
    '',
    '',
    '',
    '',
    '',
    totals.totalPrincipal,
    '',
    '',
    '',
    '',
    ''
  ]);

  const worksheet = XLSX.utils.aoa_to_sheet(aoaData);

  // Autoajuste de Anchos de Columna
  worksheet['!cols'] = [
    { wch: 16 }, // ID
    { wch: 26 }, // Nombre
    { wch: 18 }, // Doc
    { wch: 16 }, // Phone
    { wch: 16 }, // Tipo
    { wch: 16 }, // Metodo
    { wch: 18 }, // Monto
    { wch: 14 }, // Tasa
    { wch: 10 }, // Cuotas
    { wch: 14 }, // Frecuencia
    { wch: 14 }, // Estado
    { wch: 14 }, // Fecha
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));

  const fileName = `PrestamosPro_Reporte_${titleSuffix.replace(/\s+/g, '_')}_${now.toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(workbook, fileName);
}

export function exportSingleLoanToExcel(loan: Loan, settings: SystemSettings) {
  const curr = settings.currencySymbol || '$';
  const now = new Date();

  const aoaSummary: any[][] = [
    [settings.companyName || 'PrestamosPro', 'ESTADO DE CUENTA PRÉSTAMO'],
    [`ID Préstamo: #${loan.id}`, `Fecha: ${now.toLocaleDateString('es-ES')}`],
    [],
    ['DATOS DEL CLIENTE Y PRÉSTAMO'],
    ['Cliente:', loan.clientName, 'Monto Principal:', loan.amount],
    ['Documento / Cédula:', loan.clientDoc, 'Tasa Interés (%):', loan.interestRate],
    ['Teléfono:', loan.clientPhone, 'Cuotas Totales:', loan.term],
    ['Estado Actual:', loan.status, 'Frecuencia Pago:', loan.paymentFrequency],
    [],
    ['TABLA DE AMORTIZACIÓN Y PAGOS'],
    ['# Cuota', 'Fecha Vencimiento', `Monto Cuota (${curr})`, 'Capital', 'Interés', 'Estado', `Monto Pagado (${curr})`, `Saldo Restante (${curr})`]
  ];

  loan.schedule.forEach(s => {
    aoaSummary.push([
      s.installmentNumber,
      s.dueDate,
      s.paymentAmount,
      s.principalAmount,
      s.interestAmount,
      s.status,
      s.paidAmount,
      s.remainingBalance,
    ]);
  });

  const worksheet = XLSX.utils.aoa_to_sheet(aoaSummary);
  worksheet['!cols'] = [
    { wch: 12 },
    { wch: 18 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 18 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Detalle_Prestamo');

  XLSX.writeFile(workbook, `PrestamosPro_Prestamo_${loan.clientName.replace(/\s+/g, '_')}_#${loan.id.slice(-6)}.xlsx`);
}

export function exportClientsToExcel(
  clients: Client[],
  loans: Loan[],
  settings: SystemSettings,
  titleSuffix: string = 'Listado General'
) {
  const curr = settings.currencySymbol || '$';
  const totals = calculateClientTotals(clients, loans);
  const now = new Date();

  const aoaData: any[][] = [
    [settings.companyName || 'PrestamosPro'],
    [`REPORTE DE CLIENTES - ${titleSuffix.toUpperCase()}`],
    [`Fecha: ${now.toLocaleDateString('es-ES')} ${now.toLocaleTimeString('es-ES')}`],
    [],
    [`Total Clientes: ${totals.totalClients}`, `Total Préstamos Asociados: ${totals.totalLoans}`, `Deuda Activa Total: ${totals.totalActiveDebt}`],
    [],
    ['ID Cliente', 'Nombre Cliente', 'Cédula / Documento', 'Teléfono', 'Email', 'Dirección', 'Préstamos Registrados', `Deuda Activa (${curr})`, 'Fecha Registro']
  ];

  clients.forEach(c => {
    const clientLoans = loans.filter(l => l.clientId === c.id || l.clientDoc === c.documentId);
    let activeDebt = 0;
    clientLoans.filter(l => l.status === 'ACTIVO' || l.status === 'MORA').forEach(l => {
      l.schedule.forEach(s => {
        if (s.status !== 'PAGADO') {
          activeDebt += Math.max(0, s.paymentAmount - s.paidAmount);
        }
      });
    });

    aoaData.push([
      c.id,
      c.name,
      c.documentId,
      c.phone,
      c.email || '',
      c.address || '',
      clientLoans.length,
      activeDebt,
      c.createdAt ? formatDate(c.createdAt) : '',
    ]);
  });

  const worksheet = XLSX.utils.aoa_to_sheet(aoaData);
  worksheet['!cols'] = [
    { wch: 16 },
    { wch: 26 },
    { wch: 18 },
    { wch: 16 },
    { wch: 24 },
    { wch: 24 },
    { wch: 14 },
    { wch: 18 },
    { wch: 14 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Clientes');

  XLSX.writeFile(workbook, `PrestamosPro_Clientes_${titleSuffix.replace(/\s+/g, '_')}_${now.toISOString().slice(0, 10)}.xlsx`);
}

// ==========================================
// IMPRESIÓN Y VISTA PREVIA
// ==========================================

export function printLoansReport(
  loans: Loan[],
  settings: SystemSettings,
  titleSuffix: string = 'Reporte General'
) {
  const printWindow = window.open('', '_blank', 'width=900,height=800');
  if (!printWindow) return;

  const curr = settings.currencySymbol || '$';
  const totals = calculateLoanTotals(loans);
  const now = new Date();

  const rowsHtml = loans.map(l => `
    <tr>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; font-family: monospace;">#${l.id.slice(-6)}</td>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">${l.clientName}</td>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${l.clientDoc}</td>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${getLoanTypeInfo(l.loanType).label}</td>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold;">${formatCurrency(l.amount, curr)}</td>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: center;">${l.interestRate}%</td>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: center;">${l.term}</td>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: center;">${l.paymentFrequency}</td>
      <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: bold;">${l.status}</td>
    </tr>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>Impresión de Reporte - ${titleSuffix}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; color: #0f172a; line-height: 1.4; font-size: 12px; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 16px; }
        .company-name { font-size: 20px; font-weight: bold; color: #4f46e5; }
        .report-title { font-size: 14px; font-weight: bold; color: #334155; }
        .summary-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; font-size: 11px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th { background: #4f46e5; color: white; padding: 8px; text-align: left; font-size: 11px; }
        .btn-print { background: #4f46e5; color: white; border: none; padding: 10px 20px; font-weight: bold; border-radius: 6px; cursor: pointer; margin-bottom: 16px; }
        @media print { .btn-print { display: none; } }
      </style>
    </head>
    <body>
      <button class="btn-print" onclick="window.print()">🖨 Imprimir Ahora</button>
      <div class="header">
        <div>
          <div class="company-name">${settings.companyName || 'PrestamosPro'}</div>
          <div class="report-title">REPORTE DE PRÉSTAMOS - ${titleSuffix.toUpperCase()}</div>
        </div>
        <div style="text-align: right; color: #64748b; font-size: 11px;">
          <div>Fecha: ${now.toLocaleDateString('es-ES')} ${now.toLocaleTimeString('es-ES')}</div>
          <div>Usuario: Administrador</div>
        </div>
      </div>

      <div class="summary-box">
        <div><strong>Total Registros:</strong> ${totals.totalRecords}</div>
        <div><strong>Clientes:</strong> ${totals.totalClientsCount}</div>
        <div><strong>Monto Principal:</strong> ${formatCurrency(totals.totalPrincipal, curr)}</div>
        <div><strong>Total Pagado:</strong> ${formatCurrency(totals.totalPaid, curr)}</div>
        <div><strong>Saldo Pendiente:</strong> ${formatCurrency(totals.totalPending, curr)}</div>
      </div>

      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Cliente</th>
            <th>Cédula</th>
            <th>Tipo</th>
            <th style="text-align: right;">Monto</th>
            <th style="text-align: center;">Tasa</th>
            <th style="text-align: center;">Cuotas</th>
            <th style="text-align: center;">Frecuencia</th>
            <th style="text-align: center;">Estado</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}

export function printSingleLoanReport(
  loan: Loan,
  settings: SystemSettings
) {
  const printWindow = window.open('', '_blank', 'width=850,height=800');
  if (!printWindow) return;

  const curr = settings.currencySymbol || '$';
  const now = new Date();

  const rowsHtml = loan.schedule.map(s => `
    <tr>
      <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: bold;">Cuota #${s.installmentNumber}</td>
      <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0;">${formatDate(s.dueDate)}</td>
      <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold;">${formatCurrency(s.paymentAmount, curr)}</td>
      <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: right;">${formatCurrency(s.principalAmount, curr)}</td>
      <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: right;">${formatCurrency(s.interestAmount, curr)}</td>
      <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: bold;">${s.status}</td>
      <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #15803d; font-weight: bold;">${formatCurrency(s.paidAmount, curr)}</td>
      <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold;">${formatCurrency(s.remainingBalance, curr)}</td>
    </tr>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>Ficha Préstamo #${loan.id.slice(-6)} - ${loan.clientName}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; color: #0f172a; line-height: 1.4; font-size: 12px; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 16px; }
        .company-name { font-size: 20px; font-weight: bold; color: #4f46e5; }
        .report-title { font-size: 14px; font-weight: bold; color: #334155; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-bottom: 16px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th { background: #4f46e5; color: white; padding: 8px; text-align: left; font-size: 11px; }
        .btn-print { background: #4f46e5; color: white; border: none; padding: 10px 20px; font-weight: bold; border-radius: 6px; cursor: pointer; margin-bottom: 16px; }
        @media print { .btn-print { display: none; } }
      </style>
    </head>
    <body>
      <button class="btn-print" onclick="window.print()">🖨 Imprimir Ficha Préstamo</button>
      <div class="header">
        <div>
          <div class="company-name">${settings.companyName || 'PrestamosPro'}</div>
          <div class="report-title">FICHA TÉCNICA DE PRÉSTAMO Y TABLA DE AMORTIZACIÓN</div>
        </div>
        <div style="text-align: right; color: #64748b; font-size: 11px;">
          <div>Préstamo #${loan.id.slice(-6)}</div>
          <div>Fecha: ${now.toLocaleDateString('es-ES')}</div>
        </div>
      </div>

      <div class="info-grid">
        <div>
          <div><strong>Cliente:</strong> ${loan.clientName}</div>
          <div><strong>Cédula / Documento:</strong> ${loan.clientDoc}</div>
          <div><strong>Teléfono:</strong> ${loan.clientPhone}</div>
        </div>
        <div>
          <div><strong>Monto Principal:</strong> ${formatCurrency(loan.amount, curr)}</div>
          <div><strong>Tasa / Cuotas:</strong> ${loan.interestRate}% (${loan.term} cuotas ${loan.paymentFrequency.toLowerCase()})</div>
          <div><strong>Estado Préstamo:</strong> ${loan.status}</div>
        </div>
      </div>

      <h3>CALENDARIO DE PAGOS</h3>
      <table>
        <thead>
          <tr>
            <th style="text-align: center;">Cuota</th>
            <th>Vencimiento</th>
            <th style="text-align: right;">Cuota Fija</th>
            <th style="text-align: right;">Capital</th>
            <th style="text-align: right;">Interés</th>
            <th style="text-align: center;">Estado</th>
            <th style="text-align: right;">Pagado</th>
            <th style="text-align: right;">Saldo</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}

export function printClientsReport(
  clients: Client[],
  loans: Loan[],
  settings: SystemSettings,
  titleSuffix: string = 'Listado General'
) {
  const printWindow = window.open('', '_blank', 'width=850,height=800');
  if (!printWindow) return;

  const curr = settings.currencySymbol || '$';
  const totals = calculateClientTotals(clients, loans);
  const now = new Date();

  const rowsHtml = clients.map(c => {
    const clientLoans = loans.filter(l => l.clientId === c.id || l.clientDoc === c.documentId);
    let activeDebt = 0;
    clientLoans.filter(l => l.status === 'ACTIVO' || l.status === 'MORA').forEach(l => {
      l.schedule.forEach(s => {
        if (s.status !== 'PAGADO') {
          activeDebt += Math.max(0, s.paymentAmount - s.paidAmount);
        }
      });
    });

    return `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">${c.name}</td>
        <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${c.documentId}</td>
        <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${c.phone}</td>
        <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${c.email || 'N/A'}</td>
        <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: center;">${clientLoans.length} Préstamo(s)</td>
        <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold; color: #dc2626;">${formatCurrency(activeDebt, curr)}</td>
      </tr>
    `;
  }).join('');

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>Reporte de Clientes - ${titleSuffix}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; color: #0f172a; line-height: 1.4; font-size: 12px; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 16px; }
        .company-name { font-size: 20px; font-weight: bold; color: #4f46e5; }
        .summary-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; font-size: 11px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th { background: #4f46e5; color: white; padding: 8px; text-align: left; font-size: 11px; }
        .btn-print { background: #4f46e5; color: white; border: none; padding: 10px 20px; font-weight: bold; border-radius: 6px; cursor: pointer; margin-bottom: 16px; }
        @media print { .btn-print { display: none; } }
      </style>
    </head>
    <body>
      <button class="btn-print" onclick="window.print()">🖨 Imprimir Listado</button>
      <div class="header">
        <div>
          <div class="company-name">${settings.companyName || 'PrestamosPro'}</div>
          <div>REPORTE DE CLIENTES - ${titleSuffix.toUpperCase()}</div>
        </div>
        <div style="text-align: right; color: #64748b; font-size: 11px;">
          <div>Fecha: ${now.toLocaleDateString('es-ES')}</div>
        </div>
      </div>

      <div class="summary-box">
        <div><strong>Total Clientes:</strong> ${totals.totalClients}</div>
        <div><strong>Total Préstamos:</strong> ${totals.totalLoans}</div>
        <div><strong>Deuda Activa Total:</strong> ${formatCurrency(totals.totalActiveDebt, curr)}</div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Cliente</th>
            <th>Cédula</th>
            <th>Teléfono</th>
            <th>Email</th>
            <th style="text-align: center;">Préstamos</th>
            <th style="text-align: right;">Deuda Activa</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}

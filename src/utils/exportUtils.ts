import { Loan, SystemSettings, SystemBackup } from '../types';
import { formatCurrency, formatDate } from './loanMath';

/**
 * Descarga una cadena JSON como archivo descargable
 */
export function downloadJsonBackup(backupData: SystemBackup): void {
  const jsonStr = JSON.stringify(backupData, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().split('T')[0];
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `PrestamosPro_Respaldo_${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Exporta el reporte de préstamos a formato CSV (Excel compatible)
 */
export function exportLoansToCsv(loans: Loan[], settings: SystemSettings): void {
  const headers = ['ID Préstamo', 'Cliente', 'Cédula/Doc', 'Monto Principal', 'Tasa %', 'Cuotas', 'Frecuencia', 'Estado', 'Fecha Inicio'];
  
  const rows = loans.map(l => [
    l.id,
    `"${l.clientName}"`,
    `"${l.clientDoc}"`,
    l.amount,
    l.interestRate,
    l.term,
    l.paymentFrequency,
    l.status,
    l.startDate
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `PrestamosPro_Reporte_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Imprime un recibo de pago elegante en una ventana de impresión limpia
 */
export function printPaymentReceipt(
  loan: Loan,
  installmentNum: number,
  paidAmount: number,
  paidDate: string,
  receiptNum: string,
  paymentMethod: string,
  settings: SystemSettings
): void {
  const item = loan.schedule.find(s => s.installmentNumber === installmentNum);
  const curr = settings.currencySymbol || '$';

  const printWindow = window.open('', '_blank', 'width=600,height=750');
  if (!printWindow) return;

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>Recibo de Pago #${receiptNum}</title>
      <style>
        body { font-family: 'Helvetica Neue', Arial, sans-serif; padding: 30px; color: #1e293b; background: #fff; line-height: 1.5; }
        .receipt-card { border: 2px solid #e2e8f0; border-radius: 12px; padding: 24px; max-width: 480px; margin: 0 auto; }
        .header { text-align: center; border-bottom: 2px dashed #cbd5e1; padding-bottom: 16px; margin-bottom: 20px; }
        .company-name { font-size: 20px; font-weight: bold; color: #4f46e5; text-transform: uppercase; }
        .company-sub { font-size: 12px; color: #64748b; }
        .receipt-title { font-size: 16px; font-weight: 800; margin-top: 10px; color: #0f172a; text-align: center; }
        .info-grid { margin: 20px 0; display: table; width: 100%; font-size: 13px; }
        .info-row { display: table-row; }
        .info-label { display: table-cell; padding: 6px 0; color: #64748b; font-weight: 600; width: 45%; }
        .info-val { display: table-cell; padding: 6px 0; color: #0f172a; font-weight: 700; text-align: right; }
        .amount-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0; }
        .amount-num { font-size: 28px; font-weight: 800; color: #15803d; }
        .footer { text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 16px; margin-top: 20px; }
        .btn-print { background: #4f46e5; color: #fff; border: none; padding: 10px 20px; font-size: 14px; font-weight: bold; border-radius: 6px; cursor: pointer; margin-top: 16px; width: 100%; }
        @media print { .btn-print { display: none; } }
      </style>
    </head>
    <body>
      <div class="receipt-card">
        <div class="header">
          <div class="company-name">${settings.companyName}</div>
          <div class="company-sub">${settings.companyAddress} | Tel: ${settings.companyPhone}</div>
          <div class="receipt-title">COMPROBANTE DE PAGO</div>
        </div>

        <div class="info-grid">
          <div class="info-row"><div class="info-label">No. Recibo:</div><div class="info-val">${receiptNum}</div></div>
          <div class="info-row"><div class="info-label">Fecha de Pago:</div><div class="info-val">${formatDate(paidDate)}</div></div>
          <div class="info-row"><div class="info-label">Cliente:</div><div class="info-val">${loan.clientName}</div></div>
          <div class="info-row"><div class="info-label">Cédula / Doc:</div><div class="info-val">${loan.clientDoc}</div></div>
          <div class="info-row"><div class="info-label">ID Préstamo:</div><div class="info-val">#${loan.id.slice(-6)}</div></div>
          <div class="info-row"><div class="info-label">Cuota Pagada:</div><div class="info-val">Cuota #${installmentNum} de ${loan.term}</div></div>
          <div class="info-row"><div class="info-label">Método de Pago:</div><div class="info-val">${paymentMethod}</div></div>
        </div>

        <div class="amount-box">
          <div style="font-size:12px; color:#166534; font-weight:bold;">MONTO RECIBIDO</div>
          <div class="amount-num">${formatCurrency(paidAmount, curr)}</div>
        </div>

        <div class="info-grid">
          <div class="info-row"><div class="info-label">Saldo Restante Préstamo:</div><div class="info-val">${formatCurrency(item ? item.remainingBalance : 0, curr)}</div></div>
        </div>

        <div class="footer">
          Gracias por realizar su pago a tiempo.<br/>
          Documento generado electrónicamente por PrestamosPro.
        </div>

        <button class="btn-print" onclick="window.print()">Imprimir Recibo</button>
      </div>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}

import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

// Export to PDF
export const exportToPDF = (data, title = 'Smart PA Report', columns = null) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(20);
  doc.setTextColor(0, 163, 255);
  doc.text('Smart PA', 14, 22);
  
  doc.setFontSize(14);
  doc.setTextColor(40);
  doc.text(title, 14, 32);
  
  doc.setFontSize(10);
  doc.setTextColor(128);
  doc.text(`Generated on ${new Date().toLocaleDateString()}`, 14, 40);
  
  // Table
  if (Array.isArray(data) && data.length > 0) {
    const cols = columns || Object.keys(data[0]);
    const headers = cols.map(c => c.charAt(0).toUpperCase() + c.slice(1).replace(/_/g, ' '));
    const rows = data.map(item => cols.map(col => String(item[col] ?? '')));
    
    doc.autoTable({
      startY: 48,
      head: [headers],
      body: rows,
      theme: 'grid',
      styles: { fontSize: 9, cellPadding: 4 },
      headStyles: { fillColor: [0, 163, 255], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 247, 250] }
    });
  }
  
  doc.save(`${title.replace(/\s+/g, '_')}.pdf`);
};

// Export to Excel
export const exportToExcel = (data, title = 'Smart PA Report', sheetName = 'Report') => {
  if (!Array.isArray(data) || data.length === 0) return;
  
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  
  // Auto-width columns
  const colWidths = Object.keys(data[0]).map(key => ({
    wch: Math.max(key.length, ...data.map(row => String(row[key] ?? '').length)) + 2
  }));
  ws['!cols'] = colWidths;
  
  XLSX.writeFile(wb, `${title.replace(/\s+/g, '_')}.xlsx`);
};

// Export transactions
export const exportTransactions = (transactions, format = 'pdf') => {
  const data = transactions.map(t => ({
    Date: t.date,
    Type: t.type,
    Category: t.category,
    Description: t.description,
    Amount: `₹${t.amount.toLocaleString()}`,
    Method: t.paymentMethod || 'N/A'
  }));
  
  if (format === 'pdf') {
    exportToPDF(data, 'Transaction Report', ['Date', 'Type', 'Category', 'Description', 'Amount', 'Method']);
  } else {
    exportToExcel(data, 'Transaction_Report', 'Transactions');
  }
};

// Parse CSV import
export const parseCSV = (text) => {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];
  
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  
  return lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim());
    const obj = {};
    headers.forEach((h, i) => { obj[h] = values[i] || ''; });
    
    // Normalize fields
    const amount = parseFloat((obj.amount || obj.debit || obj.credit || '0').replace(/[^0-9.-]/g, ''));
    const isCredit = (obj.type || '').toLowerCase().includes('credit') || obj.credit;
    
    return {
      date: obj.date || new Date().toISOString().split('T')[0],
      description: obj.description || obj.narration || obj.merchant || '',
      amount: Math.abs(amount),
      type: isCredit ? 'income' : 'expense',
      category: obj.category || 'Other',
      paymentMethod: obj.method || obj.mode || 'Bank Transfer'
    };
  }).filter(t => t.amount > 0);
};

// ===== Hisobot eksporti — Excel (xlsx) va PDF (jsPDF) =====

import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { fmtMoney, fmtPct, fmtDate, monthLabel } from './lib';

const TX_LABEL = {
    initial: "Boshlang'ich",
    additional: "Qo'shimcha",
    withdrawal: 'Yechib olindi',
};

const today = () => new Date().toISOString().slice(0, 10);
const fileStamp = (name) => `${name}-${today()}`;

// ---------- Excel ----------

function sheetFromRows(rows, colWidths) {
    const ws = XLSX.utils.aoa_to_sheet(rows);
    if (colWidths) ws['!cols'] = colWidths.map((wch) => ({ wch }));
    return ws;
}

// Butun hisob (portfel) bo'yicha Excel hisobot
export function exportPortfolioExcel({ portfolioName, totals, stats, profits, deposits, investors }) {
    const wb = XLSX.utils.book_new();
    const investorName = (id) => investors.find((i) => i.id === id)?.name || '—';

    // 1-varaq: umumiy ko'rsatkichlar + investorlar jadvali
    const summary = [
        ['INVESTITSIYA HISOBOTI'],
        ['Hisob:', portfolioName],
        ['Sana:', fmtDate(today())],
        [],
        ['UMUMIY KO\'RSATKICHLAR'],
        ['Jami summa (balans)', totals.totalBalance],
        ['Jami foyda', totals.totalProfit],
        ['Jami kiritilgan summa', totals.totalDeposited],
        ["Qo'shimcha kiritilgan", totals.totalAdditional],
        ['Jami yechib olingan', totals.totalWithdrawn],
        ['Sof kapital', totals.netCapital],
        ["O'rtacha oylik foiz (%)", +totals.avgPercent.toFixed(2)],
        [],
        ['INVESTORLAR'],
        ['Investor', 'Kiritilgan', "Qo'shimcha", 'Yechib olingan', 'Sof kapital', 'Foyda', 'Balans', 'Ulush (%)'],
        ...stats.map((s) => [
            s.name, s.deposited, s.additional, s.withdrawn, s.netCapital, s.profit, s.balance, +s.sharePct.toFixed(2),
        ]),
    ];
    XLSX.utils.book_append_sheet(wb, sheetFromRows(summary, [26, 15, 14, 15, 14, 12, 14, 9]), 'Umumiy');

    // 2-varaq: oylik foyda taqsimoti (uzun format)
    const profitRows = [
        ['OYLIK FOYDA TAQSIMOTI'],
        [],
        ['Oy', 'Foiz (%)', 'Investor', 'Kapital', 'Ulush (%)', 'Foyda', 'Izoh'],
    ];
    for (const p of [...profits].sort((a, b) => (a.month > b.month ? 1 : -1))) {
        for (const a of p.allocations) {
            profitRows.push([
                monthLabel(p.month), +p.percent.toFixed(2), investorName(a.investorId),
                a.capital, +a.sharePct.toFixed(2), a.profit, p.note || '',
            ]);
        }
        profitRows.push([monthLabel(p.month), +p.percent.toFixed(2), 'JAMI', '', '', p.totalProfit, '']);
    }
    XLSX.utils.book_append_sheet(wb, sheetFromRows(profitRows, [14, 8, 26, 14, 9, 12, 20]), 'Oylik foyda');

    // 3-varaq: barcha amaliyotlar
    const txRows = [
        ['BARCHA AMALIYOTLAR'],
        [],
        ['Sana', 'Investor', 'Turi', 'Summa', 'Izoh'],
        ...[...deposits]
            .sort((a, b) => (a.date > b.date ? 1 : -1))
            .map((d) => [
                fmtDate(d.date), investorName(d.investorId), TX_LABEL[d.type] || d.type,
                d.type === 'withdrawal' ? -d.amount : d.amount, d.note || '',
            ]),
    ];
    XLSX.utils.book_append_sheet(wb, sheetFromRows(txRows, [12, 26, 14, 14, 20]), 'Amaliyotlar');

    XLSX.writeFile(wb, `${fileStamp('hisobot-' + safeName(portfolioName))}.xlsx`);
}

// Bitta investor bo'yicha Excel hisobot
export function exportInvestorExcel({ portfolioName, stat, monthly, transactions }) {
    const wb = XLSX.utils.book_new();

    const rows = [
        ['INVESTOR HISOBOTI'],
        ['Investor:', stat.name],
        ['Hisob:', portfolioName],
        ['Sana:', fmtDate(today())],
        [],
        ['Umumiy balans', stat.balance],
        ['Kiritilgan summa', stat.deposited],
        ["Qo'shimcha kiritilgan", stat.additional],
        ['Yechib olingan', stat.withdrawn],
        ['Sof kapital', stat.netCapital],
        ['Jami olingan foyda', stat.profit],
        ['Ulush (%)', +stat.sharePct.toFixed(2)],
        [],
        ['OYMA-OY TARIX'],
        ['Oy', 'Kiritdi', 'Yechdi', 'Kapital', 'Foiz (%)', 'Foyda', 'Jami foyda'],
        ...monthly.map((m) => [
            monthLabel(m.month), m.deposited || '', m.withdrawn ? -m.withdrawn : '',
            m.capital, m.profit ? +m.percent.toFixed(2) : '', m.profit || '', m.cumProfit,
        ]),
        [],
        ['AMALIYOTLAR'],
        ['Sana', 'Turi', 'Summa', 'Izoh'],
        ...transactions.map((d) => [
            fmtDate(d.date), TX_LABEL[d.type] || d.type,
            d.type === 'withdrawal' ? -d.amount : d.amount, d.note || '',
        ]),
    ];
    XLSX.utils.book_append_sheet(wb, sheetFromRows(rows, [16, 13, 13, 14, 8, 12, 13]), 'Hisobot');
    XLSX.writeFile(wb, `${fileStamp('investor-' + safeName(stat.name))}.xlsx`);
}

function safeName(s) {
    return String(s).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'hisob';
}

// ---------- PDF ----------
// jsPDF standart shriftlari bilan oddiy jadval chizuvchi (A4, portret)

const PAGE = { w: 210, h: 297, mx: 14, my: 16 };
const INK = { head: [15, 23, 42], sub: [100, 116, 139], line: [226, 232, 240], zebra: [246, 248, 251], accent: [13, 148, 106], red: [190, 40, 60] };

function newDoc() {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    doc.setFont('helvetica', 'normal');
    return doc;
}

function docHeader(doc, title, subtitle) {
    doc.setFillColor(...INK.head);
    doc.rect(0, 0, PAGE.w, 26, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold').setFontSize(14);
    doc.text(title, PAGE.mx, 12);
    doc.setFont('helvetica', 'normal').setFontSize(9);
    doc.setTextColor(180, 195, 215);
    doc.text(subtitle, PAGE.mx, 19);
    doc.setTextColor(...INK.head);
    return 34;
}

function sectionTitle(doc, y, text) {
    y = pageBreak(doc, y, 12);
    doc.setFont('helvetica', 'bold').setFontSize(11);
    doc.setTextColor(...INK.head);
    doc.text(text, PAGE.mx, y);
    return y + 5;
}

function pageBreak(doc, y, need) {
    if (y + need > PAGE.h - PAGE.my) {
        doc.addPage();
        return PAGE.my;
    }
    return y;
}

// Kalit-qiymat qatorlari (umumiy ko'rsatkichlar uchun)
function kvBlock(doc, y, pairs) {
    doc.setFontSize(9.5);
    for (const [k, v, color] of pairs) {
        y = pageBreak(doc, y, 7);
        doc.setFont('helvetica', 'normal').setTextColor(...INK.sub);
        doc.text(k, PAGE.mx, y);
        doc.setFont('helvetica', 'bold').setTextColor(...(color || INK.head));
        doc.text(String(v), PAGE.w - PAGE.mx, y, { align: 'right' });
        doc.setDrawColor(...INK.line);
        doc.setLineWidth(0.15);
        doc.line(PAGE.mx, y + 1.8, PAGE.w - PAGE.mx, y + 1.8);
        y += 6.5;
    }
    return y + 2;
}

// Jadval: widths mm da, align 'L'|'R', header takrorlanadi
function table(doc, y, { widths, header, rows, aligns, colors }) {
    const x0 = PAGE.mx;
    const rowH = 7;

    const drawHeader = (yy) => {
        doc.setFillColor(...INK.head);
        doc.rect(x0, yy - 4.6, widths.reduce((a, b) => a + b, 0), 6.4, 'F');
        doc.setFont('helvetica', 'bold').setFontSize(8);
        doc.setTextColor(255, 255, 255);
        let x = x0;
        header.forEach((h, i) => {
            const align = aligns?.[i] === 'R' ? 'right' : 'left';
            doc.text(String(h), align === 'right' ? x + widths[i] - 1.5 : x + 1.5, yy, { align });
            x += widths[i];
        });
        return yy + rowH;
    };

    y = pageBreak(doc, y, 20);
    y = drawHeader(y);

    doc.setFont('helvetica', 'normal').setFontSize(8.5);
    rows.forEach((row, r) => {
        if (y + rowH > PAGE.h - PAGE.my) {
            doc.addPage();
            y = drawHeader(PAGE.my + 4);
            doc.setFont('helvetica', 'normal').setFontSize(8.5);
        }
        if (r % 2 === 1) {
            doc.setFillColor(...INK.zebra);
            doc.rect(x0, y - 4.6, widths.reduce((a, b) => a + b, 0), 6.4, 'F');
        }
        let x = x0;
        row.forEach((cell, i) => {
            const align = aligns?.[i] === 'R' ? 'right' : 'left';
            doc.setTextColor(...(colors?.(r, i, cell) || INK.head));
            doc.text(String(cell ?? ''), align === 'right' ? x + widths[i] - 1.5 : x + 1.5, y, { align });
            x += widths[i];
        });
        y += rowH - 0.6;
    });
    return y + 4;
}

// Butun hisob bo'yicha PDF hisobot
export function exportPortfolioPDF({ portfolioName, totals, stats, profits, deposits, investors }) {
    const doc = newDoc();
    const investorName = (id) => investors.find((i) => i.id === id)?.name || '—';

    let y = docHeader(doc, 'INVESTITSIYA HISOBOTI', `${portfolioName}  ·  ${fmtDate(today())}`);

    y = sectionTitle(doc, y, "Umumiy ko'rsatkichlar");
    y = kvBlock(doc, y, [
        ['Jami summa (balans)', fmtMoney(totals.totalBalance) + " so'm"],
        ['Jami foyda', '+' + fmtMoney(totals.totalProfit) + " so'm", INK.accent],
        ['Jami kiritilgan summa', fmtMoney(totals.totalDeposited) + " so'm"],
        ["Qo'shimcha kiritilgan", fmtMoney(totals.totalAdditional) + " so'm"],
        ['Jami yechib olingan', fmtMoney(totals.totalWithdrawn) + " so'm", INK.red],
        ['Sof kapital', fmtMoney(totals.netCapital) + " so'm"],
        ["O'rtacha oylik foiz", fmtPct(totals.avgPercent)],
    ]);

    y = sectionTitle(doc, y + 2, 'Investorlar');
    y = table(doc, y, {
        widths: [42, 26, 24, 24, 26, 26, 14],
        header: ['Investor', 'Kiritilgan', "Qo'shimcha", 'Yechilgan', 'Foyda', 'Balans', 'Ulush'],
        aligns: ['L', 'R', 'R', 'R', 'R', 'R', 'R'],
        rows: stats.map((s) => [
            s.name, fmtMoney(s.deposited), fmtMoney(s.additional), fmtMoney(s.withdrawn),
            '+' + fmtMoney(s.profit), fmtMoney(s.balance), fmtPct(s.sharePct, 1),
        ]),
        colors: (r, i) => (i === 4 ? INK.accent : i === 3 && stats[r].withdrawn > 0 ? INK.red : null),
    });

    y = sectionTitle(doc, y + 2, 'Oylik foyda taqsimoti');
    const profRows = [];
    for (const p of [...profits].sort((a, b) => (a.month > b.month ? 1 : -1))) {
        for (const a of p.allocations) {
            profRows.push([
                monthLabel(p.month), fmtPct(p.percent), investorName(a.investorId),
                fmtMoney(a.capital), fmtPct(a.sharePct, 1), '+' + fmtMoney(a.profit),
            ]);
        }
    }
    y = table(doc, y, {
        widths: [28, 16, 46, 32, 20, 40],
        header: ['Oy', 'Foiz', 'Investor', 'Kapital', 'Ulush', 'Foyda'],
        aligns: ['L', 'R', 'L', 'R', 'R', 'R'],
        rows: profRows,
        colors: (r, i) => (i === 5 ? INK.accent : null),
    });

    y = sectionTitle(doc, y + 2, 'Barcha amaliyotlar');
    table(doc, y, {
        widths: [26, 52, 34, 34, 36],
        header: ['Sana', 'Investor', 'Turi', 'Summa', 'Izoh'],
        aligns: ['L', 'L', 'L', 'R', 'L'],
        rows: [...deposits]
            .sort((a, b) => (a.date > b.date ? 1 : -1))
            .map((d) => [
                fmtDate(d.date), investorName(d.investorId), TX_LABEL[d.type] || d.type,
                (d.type === 'withdrawal' ? '-' : '+') + fmtMoney(d.amount), d.note || '',
            ]),
        colors: (r, i, cell) => (i === 3 ? (String(cell).startsWith('-') ? INK.red : INK.accent) : null),
    });

    doc.save(`${fileStamp('hisobot-' + safeName(portfolioName))}.pdf`);
}

// Bitta investor bo'yicha PDF hisobot
export function exportInvestorPDF({ portfolioName, stat, monthly, transactions }) {
    const doc = newDoc();
    let y = docHeader(doc, stat.name.toUpperCase(), `Investor hisoboti  ·  ${portfolioName}  ·  ${fmtDate(today())}`);

    y = sectionTitle(doc, y, "Umumiy ko'rsatkichlar");
    y = kvBlock(doc, y, [
        ['Umumiy balans', fmtMoney(stat.balance) + " so'm"],
        ['Kiritilgan summa', fmtMoney(stat.deposited) + " so'm"],
        ["Qo'shimcha kiritilgan", fmtMoney(stat.additional) + " so'm"],
        ['Yechib olingan', fmtMoney(stat.withdrawn) + " so'm", INK.red],
        ['Sof kapital', fmtMoney(stat.netCapital) + " so'm"],
        ['Jami olingan foyda', '+' + fmtMoney(stat.profit) + " so'm", INK.accent],
        ['Ulush', fmtPct(stat.sharePct, 1)],
    ]);

    y = sectionTitle(doc, y + 2, 'Oyma-oy tarix');
    y = table(doc, y, {
        widths: [30, 26, 26, 28, 14, 28, 30],
        header: ['Oy', 'Kiritdi', 'Yechdi', 'Kapital', 'Foiz', 'Foyda', 'Jami foyda'],
        aligns: ['L', 'R', 'R', 'R', 'R', 'R', 'R'],
        rows: monthly.map((m) => [
            monthLabel(m.month),
            m.deposited ? '+' + fmtMoney(m.deposited) : '—',
            m.withdrawn ? '-' + fmtMoney(m.withdrawn) : '—',
            fmtMoney(m.capital),
            m.profit ? fmtPct(m.percent) : '—',
            m.profit ? '+' + fmtMoney(m.profit) : '—',
            fmtMoney(m.cumProfit),
        ]),
        colors: (r, i, cell) => {
            if (i === 2 && String(cell).startsWith('-')) return INK.red;
            if (i === 5 && String(cell).startsWith('+')) return INK.accent;
            return null;
        },
    });

    y = sectionTitle(doc, y + 2, 'Amaliyotlar');
    table(doc, y, {
        widths: [30, 40, 40, 72],
        header: ['Sana', 'Turi', 'Summa', 'Izoh'],
        aligns: ['L', 'L', 'R', 'L'],
        rows: transactions.map((d) => [
            fmtDate(d.date), TX_LABEL[d.type] || d.type,
            (d.type === 'withdrawal' ? '-' : '+') + fmtMoney(d.amount), d.note || '',
        ]),
        colors: (r, i, cell) => (i === 2 ? (String(cell).startsWith('-') ? INK.red : INK.accent) : null),
    });

    doc.save(`${fileStamp('investor-' + safeName(stat.name))}.pdf`);
}

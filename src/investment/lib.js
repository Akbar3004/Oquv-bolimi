// ===== Investitsiya platformasi — yordamchi funksiyalar =====

export const UZ_MONTHS = [
    'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
    'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr',
];

export const UZ_MONTHS_SHORT = [
    'Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn',
    'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek',
];

// Diagrammalar palitrasi — qorong'i fonda (#0c1322) CVD/kontrast validatoridan o'tgan
export const CHART_COLORS = ['#0da678', '#3b82f6', '#c87f08', '#8b5cf6', '#f43f5e'];

// Investor kartalari uchun bezak gradientlari (ma'lumot kodlamaydi, faqat dizayn)
export const ACCENTS = [
    { from: '#10b981', to: '#0d9488', glow: 'rgba(16,185,129,0.35)' },
    { from: '#3b82f6', to: '#4f46e5', glow: 'rgba(59,130,246,0.35)' },
    { from: '#f59e0b', to: '#ea580c', glow: 'rgba(245,158,11,0.35)' },
    { from: '#8b5cf6', to: '#7c3aed', glow: 'rgba(139,92,246,0.35)' },
    { from: '#f43f5e', to: '#e11d48', glow: 'rgba(244,63,94,0.35)' },
    { from: '#06b6d4', to: '#0284c7', glow: 'rgba(6,182,212,0.35)' },
];

export const accentOf = (index) => ACCENTS[Math.abs(index) % ACCENTS.length];

export const uid = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// 12 500 000 → "12 500 000"
export function fmtMoney(n) {
    const v = Math.round(Number(n) || 0);
    const sign = v < 0 ? '-' : '';
    return sign + Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export const fmtSom = (n) => `${fmtMoney(n)} so'm`;

// Diagramma o'qlari uchun qisqa format
export function fmtCompact(n) {
    const v = Number(n) || 0;
    const abs = Math.abs(v);
    if (abs >= 1e9) return `${+(v / 1e9).toFixed(1)} mlrd`;
    if (abs >= 1e6) return `${+(v / 1e6).toFixed(1)} mln`;
    if (abs >= 1e3) return `${+(v / 1e3).toFixed(0)} ming`;
    return String(v);
}

export function fmtPct(n, digits = 2) {
    return `${(+Number(n).toFixed(digits)).toLocaleString('ru-RU').replace(',', '.')}%`;
}

// '2026-07' → 'Iyul 2026'
export function monthLabel(key) {
    if (!key) return '';
    const [y, m] = key.split('-');
    return `${UZ_MONTHS[Number(m) - 1]} ${y}`;
}

export function monthLabelShort(key) {
    if (!key) return '';
    const [y, m] = key.split('-');
    return `${UZ_MONTHS_SHORT[Number(m) - 1]} '${y.slice(2)}`;
}

// ISO sana yoki 'YYYY-MM-DD' → 'YYYY-MM'
export const monthKeyOf = (dateStr) => String(dateStr).slice(0, 7);

export const currentMonthKey = () => new Date().toISOString().slice(0, 7);

export const todayISO = () => new Date().toISOString().slice(0, 10);

// 'YYYY-MM-DD' → '14.07.2026'
export function fmtDate(dateStr) {
    if (!dateStr) return '';
    const [y, m, d] = String(dateStr).slice(0, 10).split('-');
    return `${d}.${m}.${y}`;
}

// Ism bosh harflari: "Akbarbek Nazirov" → "AN"
export function initials(name) {
    return String(name || '')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('');
}

// Matn ko'rinishidagi pul kiritish: "12 500 000" ↔ 12500000
export const parseMoneyInput = (str) => Number(String(str).replace(/[^\d]/g, '') || 0);
export const formatMoneyInput = (str) => {
    const digits = String(str).replace(/[^\d]/g, '');
    return digits ? fmtMoney(Number(digits)) : '';
};

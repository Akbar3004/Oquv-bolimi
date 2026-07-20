// ===== Investitsiya platformasi — ma'lumotlar ombori (localStorage) =====
//
// Model (v2 — bir nechta hisob/portfel):
//   { portfolios: [{ id, name, createdAt, investors, deposits, profits }], activeId }
//
//   investors : [{ id, name, phone, note, createdAt }]
//   deposits  : [{ id, investorId, amount, date 'YYYY-MM-DD',
//                  type 'initial'|'additional'|'withdrawal', note }]
//               ('withdrawal' — pul yechib olish; summa musbat saqlanadi,
//                hisob-kitobda ayiriladi)
//   profits   : [{ id, month 'YYYY-MM', mode 'percent'|'amount', percent, totalProfit, note,
//                  createdAt, allocations: [{ investorId, capital, profit, sharePct }] }]
//
// Foyda taqsimoti oy yopilgan paytdagi sof kapital (kiritilgan - yechilgan)
// bo'yicha SNAPSHOT sifatida saqlanadi — keyingi amaliyotlar tarixni o'zgartirmaydi.

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { uid, monthKeyOf } from './lib';

const LS_V2 = 'invest_platform_v2';
const LS_V1 = 'invest_platform_v1';

export const isWithdrawal = (t) => t.type === 'withdrawal';
const signedAmount = (t) => (isWithdrawal(t) ? -t.amount : t.amount);

function newPortfolio(name) {
    return {
        id: uid(),
        name,
        createdAt: new Date().toISOString(),
        investors: [],
        deposits: [],
        profits: [],
    };
}

function normalizePortfolio(p) {
    return {
        id: p.id || uid(),
        name: p.name || 'Hisob',
        createdAt: p.createdAt || new Date().toISOString(),
        investors: Array.isArray(p.investors) ? p.investors : [],
        deposits: Array.isArray(p.deposits) ? p.deposits : [],
        profits: Array.isArray(p.profits) ? p.profits : [],
    };
}

function normalizeState(raw) {
    const portfolios = (Array.isArray(raw?.portfolios) ? raw.portfolios : [])
        .map(normalizePortfolio);
    if (!portfolios.length) portfolios.push(newPortfolio('Asosiy hisob'));
    const activeId = portfolios.some((p) => p.id === raw?.activeId)
        ? raw.activeId
        : portfolios[0].id;
    return { portfolios, activeId };
}

// localStorage cheklangan muhitlarda (masalan, sandbox iframe) ham ishlashi uchun
const storage = {
    get(key) {
        try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
        try { localStorage.setItem(key, value); } catch { /* xotirada davom etamiz */ }
    },
};

function load() {
    try {
        const v2 = storage.get(LS_V2);
        if (v2) return normalizeState(JSON.parse(v2));
        // v1 dan ko'chirish: eski yakka hisob "Asosiy hisob" portfeliga aylanadi
        const v1 = storage.get(LS_V1);
        if (v1) {
            const data = JSON.parse(v1);
            const p = normalizePortfolio({ ...newPortfolio('Asosiy hisob'), ...data });
            return { portfolios: [p], activeId: p.id };
        }
    } catch { /* buzilgan ma'lumot — toza holatdan boshlaymiz */ }
    return normalizeState(null);
}

// ---- Hisob-kitob ----

// Investorning `month` oxirigacha sof kapitali (kiritilgan - yechilgan, 0 dan kam emas)
export function capitalUpTo(deposits, investorId, month) {
    const raw = deposits
        .filter((d) => d.investorId === investorId && monthKeyOf(d.date) <= month)
        .reduce((s, d) => s + signedAmount(d), 0);
    return Math.max(0, raw);
}

// Oy uchun foydani sof kapitalga proporsional taqsimlash.
// Yaxlitlash qoldig'i oxirgi investorga beriladi — jami aniq totalProfit bo'ladi.
export function computeAllocations(investors, deposits, month, totalProfit) {
    const caps = investors
        .map((inv) => ({ investorId: inv.id, capital: capitalUpTo(deposits, inv.id, month) }))
        .filter((c) => c.capital > 0);
    const totalCapital = caps.reduce((s, c) => s + c.capital, 0);
    if (totalCapital <= 0) return { totalCapital: 0, allocations: [] };

    let remaining = Math.round(totalProfit);
    const allocations = caps.map((c, i) => {
        const profit =
            i === caps.length - 1
                ? remaining
                : Math.round((totalProfit * c.capital) / totalCapital);
        remaining -= profit;
        return { ...c, profit, sharePct: (c.capital / totalCapital) * 100 };
    });
    return { totalCapital, allocations };
}

// ---- Context ----

const StoreCtx = createContext(null);

export function InvestStoreProvider({ children }) {
    const [state, setState] = useState(load);

    useEffect(() => {
        storage.set(LS_V2, JSON.stringify(state));
    }, [state]);

    const api = useMemo(() => {
        // Faol portfelni yangilash yordamchisi
        const patchActive = (fn) =>
            setState((s) => ({
                ...s,
                portfolios: s.portfolios.map((p) => (p.id === s.activeId ? fn(p) : p)),
            }));

        // --- Portfel (hisob) boshqaruvi ---

        const addPortfolio = (name) => {
            const p = newPortfolio(name.trim() || 'Yangi hisob');
            setState((s) => ({ portfolios: [...s.portfolios, p], activeId: p.id }));
            return p;
        };

        const renamePortfolio = (id, name) =>
            setState((s) => ({
                ...s,
                portfolios: s.portfolios.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name } : p)),
            }));

        const deletePortfolio = (id) =>
            setState((s) => {
                if (s.portfolios.length <= 1) return s; // oxirgi hisob o'chirilmaydi
                const portfolios = s.portfolios.filter((p) => p.id !== id);
                return {
                    portfolios,
                    activeId: s.activeId === id ? portfolios[0].id : s.activeId,
                };
            });

        const switchPortfolio = (id) =>
            setState((s) => (s.portfolios.some((p) => p.id === id) ? { ...s, activeId: id } : s));

        // --- Investorlar ---

        const addInvestor = ({ name, phone = '', note = '' }) => {
            const inv = { id: uid(), name: name.trim(), phone, note, createdAt: new Date().toISOString() };
            patchActive((p) => ({ ...p, investors: [...p.investors, inv] }));
            return inv;
        };

        const updateInvestor = (id, patch) =>
            patchActive((p) => ({
                ...p,
                investors: p.investors.map((i) => (i.id === id ? { ...i, ...patch } : i)),
            }));

        // Investor o'chirilganda uning amaliyotlari va foyda taqsimotlari ham olib tashlanadi
        const deleteInvestor = (id) =>
            patchActive((p) => ({
                ...p,
                investors: p.investors.filter((i) => i.id !== id),
                deposits: p.deposits.filter((d) => d.investorId !== id),
                profits: p.profits
                    .map((rec) => {
                        const allocations = rec.allocations.filter((a) => a.investorId !== id);
                        return { ...rec, allocations, totalProfit: allocations.reduce((t, a) => t + a.profit, 0) };
                    })
                    .filter((rec) => rec.allocations.length > 0),
            }));

        // --- Amaliyotlar (depozit / yechish) ---

        const addDeposit = ({ investorId, amount, date, type = 'additional', note = '' }) => {
            const dep = { id: uid(), investorId, amount: Math.round(amount), date, type, note };
            patchActive((p) => ({ ...p, deposits: [...p.deposits, dep] }));
            return dep;
        };

        const addWithdrawal = ({ investorId, amount, date, note = '' }) =>
            addDeposit({ investorId, amount, date, type: 'withdrawal', note });

        const deleteDeposit = (id) =>
            patchActive((p) => ({ ...p, deposits: p.deposits.filter((d) => d.id !== id) }));

        // --- Oylik foyda ---
        // mode: 'percent' → value = foiz; 'amount' → value = so'mdagi jami foyda
        const addProfit = ({ month, mode, value, note = '' }) => {
            let error = null;
            setState((s) => {
                const active = s.portfolios.find((p) => p.id === s.activeId);
                if (!active) return s;
                if (active.profits.some((p) => p.month === month)) {
                    error = 'Bu oy uchun foyda allaqachon kiritilgan';
                    return s;
                }
                const totalCapital = active.investors.reduce(
                    (sum, inv) => sum + capitalUpTo(active.deposits, inv.id, month), 0
                );
                if (totalCapital <= 0) {
                    error = 'Bu oygacha hech qanday kapital kiritilmagan';
                    return s;
                }
                const totalProfit = Math.round(mode === 'percent' ? (totalCapital * value) / 100 : value);
                const { allocations } = computeAllocations(active.investors, active.deposits, month, totalProfit);
                const rec = {
                    id: uid(), month, mode,
                    percent: mode === 'percent' ? value : (totalProfit / totalCapital) * 100,
                    totalProfit, note,
                    createdAt: new Date().toISOString(), allocations,
                };
                return {
                    ...s,
                    portfolios: s.portfolios.map((p) =>
                        p.id === s.activeId ? { ...p, profits: [...p.profits, rec] } : p
                    ),
                };
            });
            return error;
        };

        const deleteProfit = (id) =>
            patchActive((p) => ({ ...p, profits: p.profits.filter((r) => r.id !== id) }));

        // --- Zaxira / tiklash ---
        // v2 format (portfolios) — hammasini almashtiradi;
        // v1 format (investors/...) — faqat faol hisob ma'lumotlarini almashtiradi.
        const importData = (data) => {
            if (data && Array.isArray(data.portfolios)) {
                setState(normalizeState(data));
                return;
            }
            if (data && Array.isArray(data.investors)) {
                patchActive((p) => ({
                    ...p,
                    investors: data.investors,
                    deposits: Array.isArray(data.deposits) ? data.deposits : [],
                    profits: Array.isArray(data.profits) ? data.profits : [],
                }));
                return;
            }
            throw new Error("Fayl formati noto'g'ri");
        };

        const resetActive = () =>
            patchActive((p) => ({ ...p, investors: [], deposits: [], profits: [] }));

        return {
            addPortfolio, renamePortfolio, deletePortfolio, switchPortfolio,
            addInvestor, updateInvestor, deleteInvestor,
            addDeposit, addWithdrawal, deleteDeposit,
            addProfit, deleteProfit,
            importData, resetActive,
        };
    }, []);

    const value = useMemo(() => {
        const active =
            state.portfolios.find((p) => p.id === state.activeId) || state.portfolios[0];
        return {
            portfolios: state.portfolios,
            activePortfolio: active,
            investors: active.investors,
            deposits: active.deposits,
            profits: active.profits,
            fullState: state,
            ...api,
        };
    }, [state, api]);

    return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useInvest() {
    const ctx = useContext(StoreCtx);
    if (!ctx) throw new Error('useInvest InvestStoreProvider ichida chaqirilishi kerak');
    return ctx;
}

// ---- Selektorlar ----

// Umumiy ko'rsatkichlar (faol hisob bo'yicha)
export function useTotals() {
    const { investors, deposits, profits } = useInvest();
    return useMemo(() => computeTotals(investors, deposits, profits), [investors, deposits, profits]);
}

export function computeTotals(investors, deposits, profits) {
    const inflows = deposits.filter((d) => !isWithdrawal(d));
    const totalDeposited = inflows.reduce((s, d) => s + d.amount, 0);
    const totalAdditional = inflows.filter((d) => d.type === 'additional').reduce((s, d) => s + d.amount, 0);
    const totalWithdrawn = deposits.filter(isWithdrawal).reduce((s, d) => s + d.amount, 0);
    const totalProfit = profits.reduce((s, p) => s + p.totalProfit, 0);
    const netCapital = totalDeposited - totalWithdrawn;
    return {
        investorCount: investors.length,
        totalDeposited,
        totalAdditional,
        totalWithdrawn,
        totalProfit,
        netCapital,
        totalBalance: netCapital + totalProfit,
        avgPercent: profits.length
            ? profits.reduce((s, p) => s + p.percent, 0) / profits.length
            : 0,
    };
}

// Har bir investor bo'yicha yig'ma statistika
export function useInvestorStats() {
    const { investors, deposits, profits } = useInvest();
    return useMemo(() => computeInvestorStats(investors, deposits, profits), [investors, deposits, profits]);
}

export function computeInvestorStats(investors, deposits, profits) {
    const totalNet = investors.reduce(
        (s, inv) => s + deposits
            .filter((d) => d.investorId === inv.id)
            .reduce((t, d) => t + signedAmount(d), 0),
        0
    );
    return investors.map((inv, index) => {
        const own = deposits.filter((d) => d.investorId === inv.id);
        const deposited = own.filter((d) => !isWithdrawal(d)).reduce((s, d) => s + d.amount, 0);
        const additional = own.filter((d) => d.type === 'additional').reduce((s, d) => s + d.amount, 0);
        const withdrawn = own.filter(isWithdrawal).reduce((s, d) => s + d.amount, 0);
        const profit = profits.reduce(
            (s, p) => s + (p.allocations.find((a) => a.investorId === inv.id)?.profit || 0), 0
        );
        const netCapital = deposited - withdrawn;
        return {
            ...inv,
            index,
            deposited,
            additional,
            withdrawn,
            initial: deposited - additional,
            netCapital,
            profit,
            balance: netCapital + profit,
            sharePct: totalNet > 0 ? (netCapital / totalNet) * 100 : 0,
            depositCount: own.length,
        };
    });
}

// Oyma-oy umumiy qator (diagrammalar uchun)
export function useMonthlySeries() {
    const { deposits, profits } = useInvest();
    return useMemo(() => computeMonthlySeries(deposits, profits), [deposits, profits]);
}

export function computeMonthlySeries(deposits, profits) {
    const months = [...new Set([
        ...deposits.map((d) => monthKeyOf(d.date)),
        ...profits.map((p) => p.month),
    ])].sort();

    return months.reduce((acc, month) => {
        const prev = acc[acc.length - 1];
        const ofMonth = deposits.filter((d) => monthKeyOf(d.date) === month);
        const monthDeposits = ofMonth.filter((d) => !isWithdrawal(d)).reduce((s, d) => s + d.amount, 0);
        const monthWithdrawn = ofMonth.filter(isWithdrawal).reduce((s, d) => s + d.amount, 0);
        const rec = profits.find((p) => p.month === month);
        const cumCapital = (prev?.cumCapital || 0) + monthDeposits - monthWithdrawn;
        const cumProfit = (prev?.cumProfit || 0) + (rec?.totalProfit || 0);
        acc.push({
            month,
            deposits: monthDeposits,
            withdrawn: monthWithdrawn,
            profit: rec?.totalProfit || 0,
            percent: rec?.percent || 0,
            cumCapital,
            cumProfit,
            cumBalance: cumCapital + cumProfit,
        });
        return acc;
    }, []);
}

// Bitta investor uchun oyma-oy tarix
export function useInvestorMonthly(investorId) {
    const { deposits, profits } = useInvest();
    return useMemo(() => computeInvestorMonthly(deposits, profits, investorId), [deposits, profits, investorId]);
}

export function computeInvestorMonthly(deposits, profits, investorId) {
    const own = deposits.filter((d) => d.investorId === investorId);
    const months = [...new Set([
        ...own.map((d) => monthKeyOf(d.date)),
        ...profits
            .filter((p) => p.allocations.some((a) => a.investorId === investorId))
            .map((p) => p.month),
    ])].sort();

    return months.reduce((acc, month) => {
        const prev = acc[acc.length - 1];
        const ofMonth = own.filter((d) => monthKeyOf(d.date) === month);
        const deposited = ofMonth.filter((d) => !isWithdrawal(d)).reduce((s, d) => s + d.amount, 0);
        const withdrawn = ofMonth.filter(isWithdrawal).reduce((s, d) => s + d.amount, 0);
        const rec = profits.find((p) => p.month === month);
        const alloc = rec?.allocations.find((a) => a.investorId === investorId);
        acc.push({
            month,
            deposited,
            withdrawn,
            capital: capitalUpTo(deposits, investorId, month),
            profit: alloc?.profit || 0,
            percent: rec?.percent || 0,
            sharePct: alloc?.sharePct || 0,
            cumProfit: (prev?.cumProfit || 0) + (alloc?.profit || 0),
        });
        return acc;
    }, []);
}

// ---- Namuna ma'lumotlar ----

export function buildDemoData() {
    const inv = (name, phone) => ({ id: uid(), name, phone, note: '', createdAt: new Date().toISOString() });
    const a = inv('Akbarbek Nazirov', '+998 90 000 00 01');
    const b = inv('Jasur Karimov', '+998 91 000 00 02');
    const c = inv('Dilnoza Ergasheva', '+998 93 000 00 03');

    const dep = (investorId, amount, date, type) => ({ id: uid(), investorId, amount, date, type, note: '' });
    const deposits = [
        dep(a.id, 5_000_000, '2026-01-05', 'initial'),
        dep(b.id, 2_000_000, '2026-01-05', 'initial'),
        dep(a.id, 1_500_000, '2026-03-10', 'additional'),
        dep(c.id, 3_000_000, '2026-03-15', 'initial'),
        dep(b.id, 500_000, '2026-04-15', 'withdrawal'),
        dep(b.id, 1_000_000, '2026-05-02', 'additional'),
        dep(a.id, 2_000_000, '2026-06-20', 'additional'),
    ];

    const investors = [a, b, c];
    const profits = [];
    const percents = { '2026-01': 1.5, '2026-02': 1.2, '2026-03': 1.8, '2026-04': 1.4, '2026-05': 1.6, '2026-06': 1.3 };
    for (const [month, percent] of Object.entries(percents)) {
        const totalCapital = investors.reduce((s, i) => s + capitalUpTo(deposits, i.id, month), 0);
        const totalProfit = Math.round((totalCapital * percent) / 100);
        const { allocations } = computeAllocations(investors, deposits, month, totalProfit);
        profits.push({
            id: uid(), month, mode: 'percent', percent, totalProfit, note: '',
            createdAt: new Date().toISOString(), allocations,
        });
    }
    return { investors, deposits, profits };
}

// ===== Investitsiya platformasi — ma'lumotlar ombori (localStorage) =====
//
// Model:
//   investors : [{ id, name, phone, note, createdAt }]
//   deposits  : [{ id, investorId, amount, date 'YYYY-MM-DD', type 'initial'|'additional', note }]
//   profits   : [{ id, month 'YYYY-MM', mode 'percent'|'amount', percent, totalProfit, note,
//                  createdAt, allocations: [{ investorId, capital, profit, sharePct }] }]
//
// Foyda taqsimoti oy yopilgan paytdagi kapital bo'yicha SNAPSHOT sifatida saqlanadi —
// keyin kiritilgan depozitlar tarixni o'zgartirmaydi.

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { uid, monthKeyOf } from './lib';

const LS_KEY = 'invest_platform_v1';

const EMPTY = { investors: [], deposits: [], profits: [] };

function load() {
    try {
        const raw = localStorage.getItem(LS_KEY);
        if (!raw) return EMPTY;
        const data = JSON.parse(raw);
        return {
            investors: Array.isArray(data.investors) ? data.investors : [],
            deposits: Array.isArray(data.deposits) ? data.deposits : [],
            profits: Array.isArray(data.profits) ? data.profits : [],
        };
    } catch {
        return EMPTY;
    }
}

// ---- Hisob-kitob ----

// Investorning `month` oxirigacha kiritgan jami kapitali
export function capitalUpTo(deposits, investorId, month) {
    return deposits
        .filter((d) => d.investorId === investorId && monthKeyOf(d.date) <= month)
        .reduce((s, d) => s + d.amount, 0);
}

// Oy uchun foydani kapitalga proporsional taqsimlash.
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
        localStorage.setItem(LS_KEY, JSON.stringify(state));
    }, [state]);

    const api = useMemo(() => {
        const addInvestor = ({ name, phone = '', note = '' }) => {
            const inv = { id: uid(), name: name.trim(), phone, note, createdAt: new Date().toISOString() };
            setState((s) => ({ ...s, investors: [...s.investors, inv] }));
            return inv;
        };

        const updateInvestor = (id, patch) =>
            setState((s) => ({
                ...s,
                investors: s.investors.map((i) => (i.id === id ? { ...i, ...patch } : i)),
            }));

        // Investor o'chirilganda uning depozitlari va foyda taqsimotlari ham olib tashlanadi;
        // yozuv jami foydasi qolgan taqsimotlar yig'indisiga moslanadi.
        const deleteInvestor = (id) =>
            setState((s) => ({
                investors: s.investors.filter((i) => i.id !== id),
                deposits: s.deposits.filter((d) => d.investorId !== id),
                profits: s.profits
                    .map((p) => {
                        const allocations = p.allocations.filter((a) => a.investorId !== id);
                        return { ...p, allocations, totalProfit: allocations.reduce((t, a) => t + a.profit, 0) };
                    })
                    .filter((p) => p.allocations.length > 0),
            }));

        const addDeposit = ({ investorId, amount, date, type = 'additional', note = '' }) => {
            const dep = { id: uid(), investorId, amount: Math.round(amount), date, type, note };
            setState((s) => ({ ...s, deposits: [...s.deposits, dep] }));
            return dep;
        };

        const deleteDeposit = (id) =>
            setState((s) => ({ ...s, deposits: s.deposits.filter((d) => d.id !== id) }));

        // mode: 'percent' → value = foiz; 'amount' → value = so'mdagi jami foyda
        const addProfit = ({ month, mode, value, note = '' }) => {
            let error = null;
            setState((s) => {
                if (s.profits.some((p) => p.month === month)) {
                    error = 'Bu oy uchun foyda allaqachon kiritilgan';
                    return s;
                }
                const totalCapital = s.investors.reduce(
                    (sum, inv) => sum + capitalUpTo(s.deposits, inv.id, month), 0
                );
                if (totalCapital <= 0) {
                    error = 'Bu oygacha hech qanday kapital kiritilmagan';
                    return s;
                }
                const totalProfit = Math.round(mode === 'percent' ? (totalCapital * value) / 100 : value);
                const { allocations } = computeAllocations(s.investors, s.deposits, month, totalProfit);
                const percent = mode === 'percent' ? value : (totalProfit / totalCapital) * 100;
                const rec = {
                    id: uid(), month, mode, percent, totalProfit, note,
                    createdAt: new Date().toISOString(), allocations,
                };
                return { ...s, profits: [...s.profits, rec] };
            });
            return error;
        };

        const deleteProfit = (id) =>
            setState((s) => ({ ...s, profits: s.profits.filter((p) => p.id !== id) }));

        const importData = (data) => {
            if (!data || !Array.isArray(data.investors)) throw new Error('Fayl formati noto\'g\'ri');
            setState({
                investors: data.investors,
                deposits: data.deposits || [],
                profits: data.profits || [],
            });
        };

        const resetAll = () => setState(EMPTY);

        return { addInvestor, updateInvestor, deleteInvestor, addDeposit, deleteDeposit, addProfit, deleteProfit, importData, resetAll };
    }, []);

    const value = useMemo(() => ({ ...state, ...api }), [state, api]);
    return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useInvest() {
    const ctx = useContext(StoreCtx);
    if (!ctx) throw new Error('useInvest InvestStoreProvider ichida chaqirilishi kerak');
    return ctx;
}

// ---- Selektorlar ----

// Umumiy ko'rsatkichlar
export function useTotals() {
    const { investors, deposits, profits } = useInvest();
    return useMemo(() => {
        const totalDeposited = deposits.reduce((s, d) => s + d.amount, 0);
        const totalInitial = deposits.filter((d) => d.type === 'initial').reduce((s, d) => s + d.amount, 0);
        const totalAdditional = deposits.filter((d) => d.type === 'additional').reduce((s, d) => s + d.amount, 0);
        const totalProfit = profits.reduce((s, p) => s + p.totalProfit, 0);
        return {
            investorCount: investors.length,
            totalDeposited,
            totalInitial,
            totalAdditional,
            totalProfit,
            totalBalance: totalDeposited + totalProfit,
            avgPercent: profits.length
                ? profits.reduce((s, p) => s + p.percent, 0) / profits.length
                : 0,
        };
    }, [investors, deposits, profits]);
}

// Har bir investor bo'yicha yig'ma statistika
export function useInvestorStats() {
    const { investors, deposits, profits } = useInvest();
    return useMemo(() => {
        const totalCapital = deposits.reduce((s, d) => s + d.amount, 0);
        return investors.map((inv, index) => {
            const own = deposits.filter((d) => d.investorId === inv.id);
            const deposited = own.reduce((s, d) => s + d.amount, 0);
            const additional = own.filter((d) => d.type === 'additional').reduce((s, d) => s + d.amount, 0);
            const profit = profits.reduce(
                (s, p) => s + (p.allocations.find((a) => a.investorId === inv.id)?.profit || 0), 0
            );
            return {
                ...inv,
                index,
                deposited,
                additional,
                initial: deposited - additional,
                profit,
                balance: deposited + profit,
                sharePct: totalCapital > 0 ? (deposited / totalCapital) * 100 : 0,
                depositCount: own.length,
            };
        });
    }, [investors, deposits, profits]);
}

// Oyma-oy umumiy qator: depozitlar, foyda, yig'ilgan kapital/foyda (diagrammalar uchun)
export function useMonthlySeries() {
    const { deposits, profits } = useInvest();
    return useMemo(() => {
        const months = [...new Set([
            ...deposits.map((d) => monthKeyOf(d.date)),
            ...profits.map((p) => p.month),
        ])].sort();

        return months.reduce((acc, month) => {
            const prev = acc[acc.length - 1];
            const monthDeposits = deposits
                .filter((d) => monthKeyOf(d.date) === month)
                .reduce((s, d) => s + d.amount, 0);
            const rec = profits.find((p) => p.month === month);
            const cumCapital = (prev?.cumCapital || 0) + monthDeposits;
            const cumProfit = (prev?.cumProfit || 0) + (rec?.totalProfit || 0);
            acc.push({
                month,
                deposits: monthDeposits,
                profit: rec?.totalProfit || 0,
                percent: rec?.percent || 0,
                cumCapital,
                cumProfit,
                cumBalance: cumCapital + cumProfit,
            });
            return acc;
        }, []);
    }, [deposits, profits]);
}

// Bitta investor uchun oyma-oy tarix
export function useInvestorMonthly(investorId) {
    const { deposits, profits } = useInvest();
    return useMemo(() => {
        const own = deposits.filter((d) => d.investorId === investorId);
        const months = [...new Set([
            ...own.map((d) => monthKeyOf(d.date)),
            ...profits
                .filter((p) => p.allocations.some((a) => a.investorId === investorId))
                .map((p) => p.month),
        ])].sort();

        return months.reduce((acc, month) => {
            const prev = acc[acc.length - 1];
            const deposited = own
                .filter((d) => monthKeyOf(d.date) === month)
                .reduce((s, d) => s + d.amount, 0);
            const capital = capitalUpTo(deposits, investorId, month);
            const rec = profits.find((p) => p.month === month);
            const alloc = rec?.allocations.find((a) => a.investorId === investorId);
            acc.push({
                month,
                deposited,
                capital,
                profit: alloc?.profit || 0,
                percent: rec?.percent || 0,
                sharePct: alloc?.sharePct || 0,
                cumProfit: (prev?.cumProfit || 0) + (alloc?.profit || 0),
            });
            return acc;
        }, []);
    }, [deposits, profits, investorId]);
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

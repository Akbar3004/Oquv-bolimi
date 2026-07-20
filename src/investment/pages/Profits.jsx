// ===== Oylik foyda — kiritish, avtomatik taqsimlash va tarix =====

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    TrendingUp, Percent, Coins, Trash2, ChevronDown, CalendarDays, PieChart as PieIcon,
} from 'lucide-react';
import { useInvest, computeAllocations, capitalUpTo } from '../store';
import { fmtMoney, fmtSom, fmtPct, monthLabel, currentMonthKey, accentOf } from '../lib';
import { Glass, Btn, Field, MoneyInput, inputCls, Confirm, PageHead, Avatar, Tag, useToast } from '../components/ui';

export default function Profits() {
    const store = useInvest();
    const [toastNode, toast] = useToast();

    const [month, setMonth] = useState(currentMonthKey());
    const [mode, setMode] = useState('percent'); // 'percent' | 'amount'
    const [percentStr, setPercentStr] = useState('');
    const [amount, setAmount] = useState(0);
    const [note, setNote] = useState('');
    const [error, setError] = useState('');
    const [deleteId, setDeleteId] = useState(null);
    const [openId, setOpenId] = useState(null);

    const percent = Number(percentStr.replace(',', '.')) || 0;

    // Jonli taqsimot ko'rinishi — saqlashdan oldin
    const preview = useMemo(() => {
        const totalCapital = store.investors.reduce(
            (s, inv) => s + capitalUpTo(store.deposits, inv.id, month), 0
        );
        if (totalCapital <= 0) return { totalCapital: 0, totalProfit: 0, allocations: [] };
        const totalProfit = Math.round(mode === 'percent' ? (totalCapital * percent) / 100 : amount);
        const { allocations } = computeAllocations(store.investors, store.deposits, month, totalProfit);
        return { totalCapital, totalProfit, allocations };
    }, [store.investors, store.deposits, month, mode, percent, amount]);

    const monthTaken = store.profits.some((p) => p.month === month);
    const valueOk = mode === 'percent' ? percent > 0 : amount > 0;
    const canSave = !monthTaken && valueOk && preview.totalCapital > 0;

    const submit = (e) => {
        e.preventDefault();
        const err = store.addProfit({
            month, mode,
            value: mode === 'percent' ? percent : amount,
            note,
        });
        if (err) { setError(err); return; }
        setError('');
        setPercentStr('');
        setAmount(0);
        setNote('');
        toast(`${monthLabel(month)} foydasi taqsimlandi`);
    };

    const history = useMemo(
        () => [...store.profits].sort((a, b) => (a.month < b.month ? 1 : -1)),
        [store.profits]
    );

    const investorName = (id) => store.investors.find((i) => i.id === id)?.name || 'O\'chirilgan investor';
    const investorIndex = (id) => store.investors.findIndex((i) => i.id === id);

    return (
        <div className="space-y-6">
            {toastNode}
            <PageHead
                title="Oylik foyda"
                subtitle="Oy yakunidagi foydani kiriting — tizim uni kapitalga qarab avtomatik taqsimlaydi"
            />

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
                {/* Kiritish formasi */}
                <Glass className="p-5 lg:col-span-2">
                    <div className="flex items-center gap-2.5 mb-5">
                        <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_10px_24px_-8px_rgba(16,185,129,0.5)]">
                            <TrendingUp className="w-4.5 h-4.5 w-[18px] h-[18px]" />
                        </span>
                        <h3 className="text-sm font-bold text-white">Foyda kiritish</h3>
                    </div>

                    <form onSubmit={submit} className="space-y-4">
                        <Field label="Qaysi oy uchun">
                            <input
                                type="month" className={inputCls} value={month}
                                onChange={(e) => { setMonth(e.target.value); setError(''); }}
                            />
                        </Field>

                        {/* Foiz / summa rejimi */}
                        <div>
                            <span className="block text-[13px] font-medium text-slate-400 mb-1.5">Kiritish usuli</span>
                            <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/[0.04] border border-white/[0.08] p-1">
                                <ModeBtn active={mode === 'percent'} onClick={() => setMode('percent')} icon={Percent} label="Foizda" />
                                <ModeBtn active={mode === 'amount'} onClick={() => setMode('amount')} icon={Coins} label="Summada" />
                            </div>
                        </div>

                        {mode === 'percent' ? (
                            <Field label="Oylik foyda foizi" hint="Masalan: 1.5 — jami kapitalning 1,5 foizi">
                                <div className="relative">
                                    <input
                                        type="text" inputMode="decimal"
                                        className={inputCls + ' pr-10 [font-variant-numeric:tabular-nums]'}
                                        placeholder="1.5"
                                        value={percentStr}
                                        onChange={(e) => setPercentStr(e.target.value.replace(/[^\d.,]/g, ''))}
                                    />
                                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500">%</span>
                                </div>
                            </Field>
                        ) : (
                            <Field label="Jami foyda summasi">
                                <MoneyInput value={amount} onChange={setAmount} />
                            </Field>
                        )}

                        <Field label="Izoh (ixtiyoriy)">
                            <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Masalan: savdo foydasi" />
                        </Field>

                        {monthTaken && (
                            <p className="text-xs font-medium text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3.5 py-2.5">
                                {monthLabel(month)} uchun foyda allaqachon kiritilgan. Qayta kiritish uchun avval tarixdan o'chiring.
                            </p>
                        )}
                        {!monthTaken && preview.totalCapital <= 0 && (
                            <p className="text-xs font-medium text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3.5 py-2.5">
                                Bu oygacha hech qanday kapital kiritilmagan.
                            </p>
                        )}
                        {error && (
                            <p className="text-xs font-medium text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5">{error}</p>
                        )}

                        <Btn type="submit" className="w-full" disabled={!canSave}>
                            <PieIcon className="w-4 h-4" /> Taqsimlash va saqlash
                        </Btn>
                    </form>
                </Glass>

                {/* Jonli taqsimot ko'rinishi */}
                <Glass className="p-5 lg:col-span-3">
                    <h3 className="text-sm font-bold text-white">Taqsimot ko'rinishi</h3>
                    <p className="text-xs text-slate-500 mt-0.5 mb-4">
                        {monthLabel(month)} — jami kapital: <span className="text-slate-300 font-semibold">{fmtSom(preview.totalCapital)}</span>
                    </p>

                    {preview.allocations.length && valueOk ? (
                        <>
                            <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.06] px-4 py-3.5 mb-4 flex items-center justify-between">
                                <span className="text-[13px] font-medium text-slate-300">Taqsimlanadigan jami foyda</span>
                                <span className="text-lg font-bold text-emerald-400 [font-variant-numeric:tabular-nums]">
                                    +{fmtSom(preview.totalProfit)}
                                </span>
                            </div>
                            <ul className="space-y-2">
                                {preview.allocations.map((a) => {
                                    const idx = investorIndex(a.investorId);
                                    const acc = accentOf(idx);
                                    return (
                                        <li key={a.investorId} className="flex items-center gap-3 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3.5 py-3">
                                            <Avatar name={investorName(a.investorId)} index={idx} size="sm" />
                                            <div className="min-w-0 flex-1">
                                                <p className="text-[13px] font-semibold text-white truncate">{investorName(a.investorId)}</p>
                                                <div className="mt-1.5 h-1.5 rounded-full bg-white/[0.07] overflow-hidden max-w-[220px]">
                                                    <div
                                                        className="h-full rounded-full transition-all duration-500"
                                                        style={{ width: `${a.sharePct}%`, background: `linear-gradient(90deg, ${acc.from}, ${acc.to})` }}
                                                    />
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <p className="text-[13px] font-bold text-emerald-400 [font-variant-numeric:tabular-nums]">+{fmtMoney(a.profit)}</p>
                                                <p className="text-[11px] text-slate-500 [font-variant-numeric:tabular-nums]">
                                                    {fmtMoney(a.capital)} · {fmtPct(a.sharePct, 1)}
                                                </p>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </>
                    ) : (
                        <div className="h-40 flex flex-col items-center justify-center text-center text-sm text-slate-600 gap-1">
                            <PieIcon className="w-6 h-6 mb-1" />
                            Foiz yoki summa kiriting — taqsimot shu yerda jonli ko'rinadi
                        </div>
                    )}
                </Glass>
            </div>

            {/* Tarix */}
            <Glass className="p-5">
                <h3 className="text-sm font-bold text-white mb-1">Foyda tarixi</h3>
                <p className="text-xs text-slate-500 mb-4">Kim qanchadan oyma-oy foyda olgan — barcha yozuvlar</p>

                {history.length ? (
                    <ul className="space-y-2">
                        {history.map((p) => (
                            <li key={p.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden">
                                <button
                                    onClick={() => setOpenId(openId === p.id ? null : p.id)}
                                    className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-white/[0.03] transition-colors text-left"
                                >
                                    <span className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-400 flex items-center justify-center shrink-0">
                                        <CalendarDays className="w-4.5 h-4.5 w-[18px] h-[18px]" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-bold text-white">{monthLabel(p.month)}</p>
                                        <p className="text-[11px] text-slate-500">
                                            {p.allocations.length} investorga taqsimlangan{p.note ? ` · ${p.note}` : ''}
                                        </p>
                                    </div>
                                    <Tag>{fmtPct(p.percent)}</Tag>
                                    <span className="text-sm font-bold text-emerald-400 [font-variant-numeric:tabular-nums] shrink-0">
                                        +{fmtMoney(p.totalProfit)}
                                    </span>
                                    <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-300 ${openId === p.id ? 'rotate-180' : ''}`} />
                                </button>

                                <AnimatePresence>
                                    {openId === p.id && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                                            className="overflow-hidden"
                                        >
                                            <div className="px-4 pb-4 pt-1 border-t border-white/[0.05]">
                                                <div className="overflow-x-auto">
                                                    <table className="w-full text-sm min-w-[480px]">
                                                        <thead>
                                                            <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500">
                                                                <th className="py-2 font-semibold">Investor</th>
                                                                <th className="py-2 font-semibold text-right">Kapital</th>
                                                                <th className="py-2 font-semibold text-right">Ulush</th>
                                                                <th className="py-2 font-semibold text-right">Foyda</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {p.allocations.map((a) => (
                                                                <tr key={a.investorId} className="border-t border-white/[0.04]">
                                                                    <td className="py-2.5">
                                                                        <span className="flex items-center gap-2">
                                                                            <Avatar name={investorName(a.investorId)} index={investorIndex(a.investorId)} size="sm" />
                                                                            <span className="font-semibold text-white text-[13px]">{investorName(a.investorId)}</span>
                                                                        </span>
                                                                    </td>
                                                                    <td className="py-2.5 text-right text-slate-300 [font-variant-numeric:tabular-nums]">{fmtMoney(a.capital)}</td>
                                                                    <td className="py-2.5 text-right text-slate-400 [font-variant-numeric:tabular-nums]">{fmtPct(a.sharePct, 1)}</td>
                                                                    <td className="py-2.5 text-right font-semibold text-emerald-400 [font-variant-numeric:tabular-nums]">+{fmtMoney(a.profit)}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                                <div className="mt-3 flex justify-end">
                                                    <Btn variant="danger" className="!py-1.5 !px-3 text-xs" onClick={() => setDeleteId(p.id)}>
                                                        <Trash2 className="w-3.5 h-3.5" /> Yozuvni o'chirish
                                                    </Btn>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-sm text-slate-500">Hali foyda kiritilmagan.</p>
                )}
            </Glass>

            <Confirm
                open={!!deleteId}
                onClose={() => setDeleteId(null)}
                title="Foyda yozuvini o'chirish"
                message="Bu oyning foyda taqsimoti barcha investorlar hisobidan olib tashlanadi. Kerak bo'lsa keyin qayta kiritishingiz mumkin."
                onConfirm={() => store.deleteProfit(deleteId)}
            />
        </div>
    );
}

function ModeBtn({ active, onClick, icon: Icon, label }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition-all duration-200 ${
                active
                    ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                    : 'text-slate-400 hover:text-white'
            }`}
        >
            <Icon className="w-3.5 h-3.5" /> {label}
        </button>
    );
}

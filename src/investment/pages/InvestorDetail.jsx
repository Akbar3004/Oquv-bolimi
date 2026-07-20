// ===== Investor shaxsiy kartasi — oyma-oy tarix, depozitlar, foyda =====

import React, { useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    ArrowLeft, Wallet, TrendingUp, PiggyBank, PlusCircle, Trash2,
    ArrowUpRight, ArrowDownLeft, CalendarDays, CreditCard, Phone,
} from 'lucide-react';
import {
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import { useInvest, useInvestorStats, useInvestorMonthly } from '../store';
import { fmtMoney, fmtSom, fmtPct, fmtCompact, fmtDate, monthLabel, monthLabelShort, accentOf, initials } from '../lib';
import { Glass, Btn, Confirm, PageHead, Tag, ChartTip, CHART_INK, useToast } from '../components/ui';
import ExportMenu from '../components/ExportMenu';
import { exportInvestorExcel, exportInvestorPDF } from '../reports';
import { AddDepositModal, WithdrawModal } from './Investors';

export default function InvestorDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const store = useInvest();
    const stats = useInvestorStats();
    const monthly = useInvestorMonthly(id);
    const [toastNode, toast] = useToast();

    const stat = stats.find((s) => s.id === id);
    const [depositOpen, setDepositOpen] = useState(false);
    const [withdrawOpen, setWithdrawOpen] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleteDepositId, setDeleteDepositId] = useState(null);

    const deposits = useMemo(
        () => store.deposits.filter((d) => d.investorId === id).sort((a, b) => (a.date < b.date ? 1 : -1)),
        [store.deposits, id]
    );

    if (!stat) {
        return (
            <div className="space-y-4">
                <Link to="/investment/investors" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Investorlar
                </Link>
                <Glass className="p-8 text-center text-slate-500 text-sm">Investor topilmadi.</Glass>
            </div>
        );
    }

    const acc = accentOf(stat.index);

    return (
        <div className="space-y-6">
            {toastNode}
            <div className="flex items-center justify-between gap-3 flex-wrap">
                <Link to="/investment/investors" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Investorlar ro'yxati
                </Link>
                <div className="flex gap-2 flex-wrap">
                    <Btn onClick={() => setDepositOpen(true)}>
                        <ArrowUpRight className="w-4 h-4" /> Summa kiritish
                    </Btn>
                    <Btn variant="ghost" onClick={() => setWithdrawOpen(true)}>
                        <ArrowDownLeft className="w-4 h-4 text-rose-400" /> Pul yechish
                    </Btn>
                    <ExportMenu
                        onExcel={() => exportInvestorExcel({ portfolioName: store.activePortfolio.name, stat, monthly, transactions: deposits })}
                        onPdf={() => exportInvestorPDF({ portfolioName: store.activePortfolio.name, stat, monthly, transactions: deposits })}
                    />
                    <Btn variant="danger" onClick={() => setConfirmDelete(true)}>
                        <Trash2 className="w-4 h-4" />
                    </Btn>
                </div>
            </div>

            {/* Premium shaxsiy karta */}
            <motion.div
                initial={{ opacity: 0, y: 20, rotateX: 6 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                style={{ perspective: 1000 }}
            >
                <div
                    className="relative rounded-3xl p-6 md:p-8 overflow-hidden border border-white/[0.12] shadow-[0_40px_100px_-30px_var(--glow),inset_0_1px_0_rgba(255,255,255,0.18)]"
                    style={{
                        background: `linear-gradient(135deg, ${acc.from}22 0%, #0c1322 45%, #0c1322 60%, ${acc.to}2e 100%)`,
                        '--glow': acc.glow,
                    }}
                >
                    {/* Nur dog'lari */}
                    <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-30 pointer-events-none" style={{ background: acc.glow }} />
                    <div className="absolute -bottom-32 -left-16 w-64 h-64 rounded-full blur-3xl opacity-15 pointer-events-none" style={{ background: acc.glow }} />

                    <div className="relative flex flex-wrap items-start justify-between gap-6">
                        <div className="flex items-center gap-4">
                            <div
                                className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_16px_40px_-12px_var(--glow)]"
                                style={{ background: `linear-gradient(145deg, ${acc.from}, ${acc.to})`, '--glow': acc.glow }}
                            >
                                {initials(stat.name)}
                            </div>
                            <div>
                                <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">{stat.name}</h1>
                                <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                                    <Tag>{fmtPct(stat.sharePct, 1)} ulush</Tag>
                                    {stat.phone && (
                                        <span className="text-xs text-slate-400 flex items-center gap-1">
                                            <Phone className="w-3 h-3" /> {stat.phone}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                        <CreditCard className="w-8 h-8 text-white/25" />
                    </div>

                    <div className="relative mt-8 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                        <HeroStat label="Umumiy balans" value={fmtSom(stat.balance)} big />
                        <HeroStat label="Kiritilgan summa" value={fmtSom(stat.deposited)} />
                        <HeroStat label="Qo'shimcha kiritilgan" value={fmtSom(stat.additional)} />
                        <HeroStat label="Yechib olingan" value={stat.withdrawn ? `-${fmtSom(stat.withdrawn)}` : `0 so'm`} danger={stat.withdrawn > 0} />
                        <HeroStat label="Jami olingan foyda" value={`+${fmtSom(stat.profit)}`} accent />
                    </div>
                </div>
            </motion.div>

            {/* Oylik foyda diagrammasi */}
            <Glass className="p-5">
                <h3 className="text-sm font-bold text-white">Oylik foyda</h3>
                <p className="text-xs text-slate-500 mt-0.5 mb-4">{stat.name} har oy olgan foyda, so'mda</p>
                <div className="h-52">
                    {monthly.some((m) => m.profit > 0) ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={monthly} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barCategoryGap="32%">
                                <CartesianGrid stroke={CHART_INK.grid} vertical={false} />
                                <XAxis
                                    dataKey="month" tickFormatter={monthLabelShort}
                                    tick={{ fill: CHART_INK.axis, fontSize: 11 }}
                                    axisLine={{ stroke: CHART_INK.baseline }} tickLine={false}
                                />
                                <YAxis tickFormatter={fmtCompact} tick={{ fill: CHART_INK.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
                                <Tooltip content={<ChartTip labelFormatter={monthLabel} />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                                <Bar dataKey="profit" name="Oylik foyda" fill={acc.from} radius={[4, 4, 0, 0]} maxBarSize={36} />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full flex items-center justify-center text-sm text-slate-600">Hali foyda kiritilmagan</div>
                    )}
                </div>
            </Glass>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                {/* Oyma-oy tarix jadvali */}
                <Glass className="p-5 lg:col-span-3">
                    <h3 className="text-sm font-bold text-white mb-1">Oyma-oy tarix</h3>
                    <p className="text-xs text-slate-500 mb-4">Kapital, kiritilgan summa va foyda taqsimoti</p>
                    {monthly.length ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm min-w-[660px]">
                                <thead>
                                    <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 border-b border-white/[0.06]">
                                        <th className="pb-3 font-semibold">Oy</th>
                                        <th className="pb-3 font-semibold text-right">Kiritdi</th>
                                        <th className="pb-3 font-semibold text-right">Yechdi</th>
                                        <th className="pb-3 font-semibold text-right">Kapital</th>
                                        <th className="pb-3 font-semibold text-right">Foiz</th>
                                        <th className="pb-3 font-semibold text-right">Foyda</th>
                                        <th className="pb-3 font-semibold text-right">Jami foyda</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {[...monthly].reverse().map((m) => (
                                        <tr key={m.month} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.03] transition-colors">
                                            <td className="py-3 font-semibold text-white whitespace-nowrap">{monthLabel(m.month)}</td>
                                            <td className="py-3 text-right text-slate-300 [font-variant-numeric:tabular-nums]">
                                                {m.deposited ? `+${fmtMoney(m.deposited)}` : <span className="text-slate-600">—</span>}
                                            </td>
                                            <td className="py-3 text-right text-rose-400 [font-variant-numeric:tabular-nums]">
                                                {m.withdrawn ? `-${fmtMoney(m.withdrawn)}` : <span className="text-slate-600">—</span>}
                                            </td>
                                            <td className="py-3 text-right text-slate-300 [font-variant-numeric:tabular-nums]">{fmtMoney(m.capital)}</td>
                                            <td className="py-3 text-right text-slate-400 [font-variant-numeric:tabular-nums]">
                                                {m.profit ? fmtPct(m.percent) : <span className="text-slate-600">—</span>}
                                            </td>
                                            <td className="py-3 text-right font-semibold text-emerald-400 [font-variant-numeric:tabular-nums]">
                                                {m.profit ? `+${fmtMoney(m.profit)}` : <span className="text-slate-600">—</span>}
                                            </td>
                                            <td className="py-3 text-right font-bold text-white [font-variant-numeric:tabular-nums]">{fmtMoney(m.cumProfit)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="text-sm text-slate-500">Hali amaliyotlar yo'q.</p>
                    )}
                </Glass>

                {/* Depozitlar ro'yxati */}
                <Glass className="p-5 lg:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-bold text-white">Amaliyotlar</h3>
                            <p className="text-xs text-slate-500 mt-0.5">{deposits.length} ta amaliyot</p>
                        </div>
                        <button
                            onClick={() => setDepositOpen(true)}
                            className="w-8 h-8 rounded-lg bg-emerald-500/12 text-emerald-400 hover:bg-emerald-500/25 flex items-center justify-center transition-colors"
                            title="Summa kiritish"
                        >
                            <PlusCircle className="w-4 h-4" />
                        </button>
                    </div>
                    {deposits.length ? (
                        <ul className="space-y-1.5">
                            {deposits.map((d) => (
                                <li key={d.id} className="group flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-white/[0.04] transition-colors">
                                    <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                        d.type === 'withdrawal' ? 'bg-rose-500/12 text-rose-400'
                                            : d.type === 'initial' ? 'bg-blue-500/12 text-blue-400'
                                                : 'bg-violet-500/12 text-violet-400'
                                    }`}>
                                        {d.type === 'withdrawal' ? <ArrowDownLeft className="w-4 h-4" />
                                            : d.type === 'initial' ? <Wallet className="w-4 h-4" />
                                                : <PiggyBank className="w-4 h-4" />}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className={`text-[13px] font-semibold [font-variant-numeric:tabular-nums] ${d.type === 'withdrawal' ? 'text-rose-400' : 'text-white'}`}>
                                            {d.type === 'withdrawal' ? '-' : '+'}{fmtMoney(d.amount)} so'm
                                        </p>
                                        <p className="text-[11px] text-slate-500 flex items-center gap-1">
                                            <CalendarDays className="w-3 h-3" />
                                            {fmtDate(d.date)} · {d.type === 'withdrawal' ? 'Yechib olindi' : d.type === 'initial' ? "Boshlang'ich" : "Qo'shimcha"}
                                            {d.note ? ` · ${d.note}` : ''}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setDeleteDepositId(d.id)}
                                        className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg text-rose-400 hover:bg-rose-500/15 flex items-center justify-center transition-all"
                                        title="O'chirish"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-slate-500">Hali summa kiritilmagan.</p>
                    )}
                </Glass>
            </div>

            <AddDepositModal
                investor={depositOpen ? stat : null}
                onClose={() => setDepositOpen(false)}
                onSaved={() => toast('Summa kiritildi')}
            />
            <WithdrawModal
                investor={withdrawOpen ? stat : null}
                onClose={() => setWithdrawOpen(false)}
                onSaved={() => toast('Pul yechildi')}
            />

            <Confirm
                open={confirmDelete}
                onClose={() => setConfirmDelete(false)}
                title="Investorni o'chirish"
                message={`${stat.name} va uning barcha depozit hamda foyda tarixi butunlay o'chiriladi. Bu amalni ortga qaytarib bo'lmaydi.`}
                onConfirm={() => {
                    store.deleteInvestor(stat.id);
                    navigate('/investment/investors');
                }}
            />

            <Confirm
                open={!!deleteDepositId}
                onClose={() => setDeleteDepositId(null)}
                title="Depozitni o'chirish"
                message="Bu summa jami hisoblardan olib tashlanadi. Oldingi oylar uchun saqlangan foyda taqsimotlari o'zgarmaydi."
                onConfirm={() => store.deleteDeposit(deleteDepositId)}
            />
        </div>
    );
}

function HeroStat({ label, value, big, accent, danger }) {
    return (
        <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400/80 font-semibold">{label}</p>
            <p className={`mt-1.5 font-bold [font-variant-numeric:tabular-nums] ${big ? 'text-xl md:text-2xl' : 'text-base md:text-lg'} ${accent ? 'text-emerald-400' : danger ? 'text-rose-400' : 'text-white'}`}>
                {value}
            </p>
        </div>
    );
}

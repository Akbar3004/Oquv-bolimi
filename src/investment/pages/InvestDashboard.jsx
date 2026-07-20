// ===== Asosiy oyna — umumiy ko'rsatkichlar va diagrammalar =====

import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    Wallet, TrendingUp, PiggyBank, PlusCircle, Users, ArrowUpRight, ArrowDownLeft,
    LineChart as LineChartIcon, Sparkles,
} from 'lucide-react';
import {
    ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { useInvest, useTotals, useInvestorStats, useMonthlySeries, buildDemoData, isWithdrawal } from '../store';
import { fmtSom, fmtMoney, fmtCompact, fmtPct, monthLabel, monthLabelShort, CHART_COLORS, accentOf, fmtDate } from '../lib';
import { Glass, StatCard, EmptyState, Btn, ChartTip, PageHead, Avatar, CHART_INK } from '../components/ui';
import ExportMenu from '../components/ExportMenu';
import { exportPortfolioExcel, exportPortfolioPDF } from '../reports';

const PIE_LIMIT = 5; // undan ko'p investor "Boshqalar"ga birlashtiriladi

export default function InvestDashboard() {
    const store = useInvest();
    const totals = useTotals();
    const stats = useInvestorStats();
    const series = useMonthlySeries();

    // Ulushlar donuti: eng katta 5 ta + "Boshqalar" (sof kapital bo'yicha)
    const pieData = useMemo(() => {
        const sorted = [...stats].filter((s) => s.netCapital > 0).sort((a, b) => b.netCapital - a.netCapital);
        const top = sorted.slice(0, PIE_LIMIT);
        const rest = sorted.slice(PIE_LIMIT);
        const data = top.map((s, i) => ({ name: s.name, value: s.netCapital, color: CHART_COLORS[i] }));
        if (rest.length) {
            data.push({
                name: `Boshqalar (${rest.length})`,
                value: rest.reduce((t, s) => t + s.netCapital, 0),
                color: '#64748b',
            });
        }
        return data;
    }, [stats]);

    // So'nggi amaliyotlar (depozit + foyda yozuvlari aralash)
    const activity = useMemo(() => {
        const deps = store.deposits.map((d) => ({
            kind: isWithdrawal(d) ? 'withdrawal' : 'deposit',
            key: `d${d.id}`,
            date: d.date,
            title: store.investors.find((i) => i.id === d.investorId)?.name || '—',
            sub: isWithdrawal(d) ? 'Pul yechib olindi'
                : d.type === 'initial' ? 'Boshlang\'ich investitsiya' : 'Qo\'shimcha kiritildi',
            amount: d.amount,
        }));
        const profs = store.profits.map((p) => ({
            kind: 'profit',
            key: `p${p.id}`,
            date: `${p.month}-28`,
            title: `${monthLabel(p.month)} foydasi`,
            sub: `${fmtPct(p.percent)} · ${p.allocations.length} investorga taqsimlandi`,
            amount: p.totalProfit,
        }));
        return [...deps, ...profs].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 7);
    }, [store.deposits, store.profits, store.investors]);

    if (store.investors.length === 0) {
        return (
            <div className="space-y-6">
                <PageHead title="Asosiy oyna" subtitle="Investitsiya portfelingizning umumiy ko'rinishi" />
                <EmptyState
                    icon={LineChartIcon}
                    title="Portfel hali bo'sh"
                    message="Boshlash uchun investor qo'shing va summalarini kiriting, yoki platformani sinab ko'rish uchun namuna ma'lumotlarni yuklang."
                    action={
                        <div className="flex flex-wrap justify-center gap-2">
                            <Link to="/investment/investors">
                                <Btn><Users className="w-4 h-4" /> Investor qo'shish</Btn>
                            </Link>
                            <Btn variant="ghost" onClick={() => store.importData(buildDemoData())}>
                                <Sparkles className="w-4 h-4" /> Namuna ma'lumotlar
                            </Btn>
                        </div>
                    }
                />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <PageHead title="Asosiy oyna" subtitle={`${store.activePortfolio.name} — umumiy ko'rinish`}>
                <ExportMenu
                    onExcel={() => exportPortfolioExcel({
                        portfolioName: store.activePortfolio.name,
                        totals, stats, profits: store.profits, deposits: store.deposits, investors: store.investors,
                    })}
                    onPdf={() => exportPortfolioPDF({
                        portfolioName: store.activePortfolio.name,
                        totals, stats, profits: store.profits, deposits: store.deposits, investors: store.investors,
                    })}
                />
                <Link to="/investment/profits">
                    <Btn><TrendingUp className="w-4 h-4" /> Oylik foyda kiritish</Btn>
                </Link>
            </PageHead>

            {/* KPI kartalar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                <StatCard
                    title="Jami summa (balans)"
                    value={fmtSom(totals.totalBalance)}
                    sub="Kapital + yig'ilgan foyda"
                    icon={Wallet}
                    gradient={['#10b981', '#0d9488']}
                    glow="rgba(16,185,129,0.45)"
                    delay={0}
                />
                <StatCard
                    title="Jami foyda"
                    value={fmtSom(totals.totalProfit)}
                    sub={totals.avgPercent ? `O'rtacha ${fmtPct(totals.avgPercent)} / oy` : 'Hali foyda kiritilmagan'}
                    icon={TrendingUp}
                    gradient={['#3b82f6', '#4f46e5']}
                    glow="rgba(59,130,246,0.45)"
                    delay={0.06}
                />
                <StatCard
                    title="Jami kiritilgan summa"
                    value={fmtSom(totals.totalDeposited)}
                    sub={`${totals.investorCount} investor`}
                    icon={PiggyBank}
                    gradient={['#f59e0b', '#ea580c']}
                    glow="rgba(245,158,11,0.45)"
                    delay={0.12}
                />
                <StatCard
                    title="Qo'shimcha kiritilgan"
                    value={fmtSom(totals.totalAdditional)}
                    sub="Butun davr mobaynida"
                    icon={PlusCircle}
                    gradient={['#8b5cf6', '#7c3aed']}
                    glow="rgba(139,92,246,0.45)"
                    delay={0.18}
                />
                <StatCard
                    title="Yechib olingan"
                    value={fmtSom(totals.totalWithdrawn)}
                    sub="Butun davr mobaynida"
                    icon={ArrowDownLeft}
                    gradient={['#f43f5e', '#be123c']}
                    glow="rgba(244,63,94,0.45)"
                    delay={0.24}
                />
            </div>

            {/* Diagrammalar */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Portfel o'sishi */}
                <Glass className="p-5 lg:col-span-2">
                    <h3 className="text-sm font-bold text-white">Portfel o'sishi</h3>
                    <p className="text-xs text-slate-500 mt-0.5 mb-4">Yig'ilgan kapital va foyda, oyma-oy</p>
                    <div className="h-64">
                        {series.length ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={series} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="gCap" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.28} />
                                            <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="gProf" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#0da678" stopOpacity={0.32} />
                                            <stop offset="100%" stopColor="#0da678" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid stroke={CHART_INK.grid} vertical={false} />
                                    <XAxis
                                        dataKey="month" tickFormatter={monthLabelShort}
                                        tick={{ fill: CHART_INK.axis, fontSize: 11 }}
                                        axisLine={{ stroke: CHART_INK.baseline }} tickLine={false}
                                    />
                                    <YAxis
                                        tickFormatter={fmtCompact} tick={{ fill: CHART_INK.axis, fontSize: 11 }}
                                        axisLine={false} tickLine={false} width={64}
                                    />
                                    <Tooltip content={<ChartTip labelFormatter={monthLabel} />} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
                                    <Legend
                                        wrapperStyle={{ fontSize: 12, color: '#8b94a7' }}
                                        formatter={(v) => <span style={{ color: '#a8b1c2' }}>{v}</span>}
                                    />
                                    <Area type="monotone" dataKey="cumCapital" name="Sof kapital" stroke="#3b82f6" strokeWidth={2} fill="url(#gCap)" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#0c1322' }} />
                                    <Area type="monotone" dataKey="cumProfit" name="Yig'ilgan foyda" stroke="#0da678" strokeWidth={2} fill="url(#gProf)" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#0c1322' }} />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <ChartEmpty />
                        )}
                    </div>
                </Glass>

                {/* Ulushlar donuti */}
                <Glass className="p-5">
                    <h3 className="text-sm font-bold text-white">Investorlar ulushi</h3>
                    <p className="text-xs text-slate-500 mt-0.5 mb-2">Kiritilgan kapital bo'yicha</p>
                    {pieData.length ? (
                        <>
                            <div className="h-44">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={pieData} dataKey="value" nameKey="name"
                                            innerRadius="62%" outerRadius="92%"
                                            paddingAngle={2} strokeWidth={2} stroke="#0c1322"
                                        >
                                            {pieData.map((d) => <Cell key={d.name} fill={d.color} />)}
                                        </Pie>
                                        <Tooltip content={<ChartTip />} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <ul className="mt-3 space-y-2">
                                {pieData.map((d) => (
                                    <li key={d.name} className="flex items-center gap-2 text-xs">
                                        <span className="w-2.5 h-2.5 rounded-[4px] shrink-0" style={{ background: d.color }} />
                                        <span className="text-slate-400 truncate flex-1">{d.name}</span>
                                        <span className="font-semibold text-white [font-variant-numeric:tabular-nums]">
                                            {fmtPct((d.value / Math.max(1, totals.netCapital)) * 100, 1)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </>
                    ) : (
                        <ChartEmpty />
                    )}
                </Glass>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Oylik foyda */}
                <Glass className="p-5 lg:col-span-2">
                    <h3 className="text-sm font-bold text-white">Oylik foyda</h3>
                    <p className="text-xs text-slate-500 mt-0.5 mb-4">Har oy taqsimlangan umumiy foyda, so'mda</p>
                    <div className="h-56">
                        {series.some((s) => s.profit > 0) ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={series} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barCategoryGap="32%">
                                    <CartesianGrid stroke={CHART_INK.grid} vertical={false} />
                                    <XAxis
                                        dataKey="month" tickFormatter={monthLabelShort}
                                        tick={{ fill: CHART_INK.axis, fontSize: 11 }}
                                        axisLine={{ stroke: CHART_INK.baseline }} tickLine={false}
                                    />
                                    <YAxis
                                        tickFormatter={fmtCompact} tick={{ fill: CHART_INK.axis, fontSize: 11 }}
                                        axisLine={false} tickLine={false} width={64}
                                    />
                                    <Tooltip content={<ChartTip labelFormatter={monthLabel} />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                                    <Bar dataKey="profit" name="Oylik foyda" fill="#0da678" radius={[4, 4, 0, 0]} maxBarSize={38} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <ChartEmpty />
                        )}
                    </div>
                </Glass>

                {/* So'nggi amaliyotlar */}
                <Glass className="p-5">
                    <h3 className="text-sm font-bold text-white mb-4">So'nggi amaliyotlar</h3>
                    {activity.length ? (
                        <ul className="space-y-1">
                            {activity.map((a, i) => (
                                <motion.li
                                    key={a.key}
                                    initial={{ opacity: 0, x: -8 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.04 }}
                                    className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-white/[0.04] transition-colors"
                                >
                                    <span
                                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                            a.kind === 'profit'
                                                ? 'bg-emerald-500/12 text-emerald-400'
                                                : a.kind === 'withdrawal'
                                                    ? 'bg-rose-500/12 text-rose-400'
                                                    : 'bg-blue-500/12 text-blue-400'
                                        }`}
                                    >
                                        {a.kind === 'profit' ? <TrendingUp className="w-4 h-4" />
                                            : a.kind === 'withdrawal' ? <ArrowDownLeft className="w-4 h-4" />
                                                : <ArrowUpRight className="w-4 h-4" />}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-[13px] font-semibold text-white truncate">{a.title}</p>
                                        <p className="text-[11px] text-slate-500 truncate">{a.sub} · {fmtDate(a.date)}</p>
                                    </div>
                                    <span className={`text-[13px] font-bold [font-variant-numeric:tabular-nums] ${
                                        a.kind === 'profit' ? 'text-emerald-400'
                                            : a.kind === 'withdrawal' ? 'text-rose-400' : 'text-slate-200'
                                    }`}>
                                        {a.kind === 'withdrawal' ? '-' : '+'}{fmtMoney(a.amount)}
                                    </span>
                                </motion.li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-slate-500">Hozircha amaliyotlar yo'q.</p>
                    )}
                </Glass>
            </div>

            {/* Investorlar qisqa ro'yxati */}
            <Glass className="p-5">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h3 className="text-sm font-bold text-white">Investorlar holati</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Kim qancha kiritgan va qancha foyda olgan</p>
                    </div>
                    <Link to="/investment/investors" className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors">
                        Barchasi →
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm min-w-[720px]">
                        <thead>
                            <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 border-b border-white/[0.06]">
                                <th className="pb-3 font-semibold">Investor</th>
                                <th className="pb-3 font-semibold text-right">Kiritilgan</th>
                                <th className="pb-3 font-semibold text-right">Qo'shimcha</th>
                                <th className="pb-3 font-semibold text-right">Yechilgan</th>
                                <th className="pb-3 font-semibold text-right">Foyda</th>
                                <th className="pb-3 font-semibold text-right">Balans</th>
                                <th className="pb-3 font-semibold text-right">Ulush</th>
                            </tr>
                        </thead>
                        <tbody>
                            {stats.map((s) => (
                                <tr key={s.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.03] transition-colors">
                                    <td className="py-3">
                                        <Link to={`/investment/investors/${s.id}`} className="flex items-center gap-2.5 group">
                                            <Avatar name={s.name} index={s.index} size="sm" />
                                            <span className="font-semibold text-white group-hover:text-emerald-300 transition-colors">{s.name}</span>
                                        </Link>
                                    </td>
                                    <td className="py-3 text-right text-slate-300 [font-variant-numeric:tabular-nums]">{fmtMoney(s.deposited)}</td>
                                    <td className="py-3 text-right text-slate-400 [font-variant-numeric:tabular-nums]">{fmtMoney(s.additional)}</td>
                                    <td className="py-3 text-right [font-variant-numeric:tabular-nums]">
                                        {s.withdrawn ? <span className="text-rose-400">-{fmtMoney(s.withdrawn)}</span> : <span className="text-slate-600">—</span>}
                                    </td>
                                    <td className="py-3 text-right text-emerald-400 font-semibold [font-variant-numeric:tabular-nums]">+{fmtMoney(s.profit)}</td>
                                    <td className="py-3 text-right text-white font-bold [font-variant-numeric:tabular-nums]">{fmtMoney(s.balance)}</td>
                                    <td className="py-3 text-right">
                                        <ShareBar pct={s.sharePct} index={s.index} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Glass>
        </div>
    );
}

function ShareBar({ pct, index }) {
    const acc = accentOf(index);
    return (
        <div className="inline-flex items-center gap-2">
            <div className="w-16 h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.min(100, pct)}%`, background: `linear-gradient(90deg, ${acc.from}, ${acc.to})` }}
                />
            </div>
            <span className="text-xs font-semibold text-slate-300 [font-variant-numeric:tabular-nums] w-12 text-right">
                {fmtPct(pct, 1)}
            </span>
        </div>
    );
}

function ChartEmpty() {
    return (
        <div className="h-full flex items-center justify-center text-sm text-slate-600">
            Ma'lumot hali yetarli emas
        </div>
    );
}

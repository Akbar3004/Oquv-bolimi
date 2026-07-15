
import React, { useMemo, useState } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell, ComposedChart, Line,
} from 'recharts';
import { Download, CalendarDays, TrendingUp, Users, Clock, Percent } from 'lucide-react';
import * as XLSX from 'xlsx';
import data from '../data/texnikHisobot2025.json';

const OYLAR = data.oylar;
const SABAB_RANGLAR = ['#f59e0b', '#3b82f6', '#ef4444', '#8b5cf6'];

const foiz = (fakt, reja) => (reja > 0 ? Math.round((fakt / reja) * 1000) / 10 : 0);

const KPICard = ({ title, value, subtext, icon: Icon, color }) => (
    <div className="bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-xl p-5 shadow-sm hover:translate-y-[-2px] transition-transform duration-200">
        <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-[hsl(var(--muted-foreground))]">{title}</h3>
            <div className={`p-2 rounded-lg bg-[hsl(var(--secondary))] ${color}`}>
                <Icon className="w-5 h-5" />
            </div>
        </div>
        <div className="flex flex-col gap-1">
            <span className="text-2xl font-bold text-[hsl(var(--foreground))]">{value}</span>
            <span className="text-xs text-[hsl(var(--muted-foreground))]">{subtext}</span>
        </div>
    </div>
);

const chartTooltipStyle = {
    contentStyle: { backgroundColor: 'hsl(var(--background))', borderColor: 'hsl(var(--border))', borderRadius: '8px' },
    itemStyle: { color: 'hsl(var(--foreground))' },
};

// Davr bo'yicha jamlanma va qatorlarni tayyorlash
function davrMalumoti(davrId) {
    if (davrId === 'yillik') {
        return { turi: 'davr', nomi: '2025 yil', ...data.yillik };
    }
    if (davrId.startsWith('chorak-')) {
        const raqam = Number(davrId.split('-')[1]);
        const ch = data.choraklar.find(c => c.raqam === raqam);
        return { turi: 'davr', nomi: `${raqam}-chorak`, ...ch };
    }
    const raqam = Number(davrId.split('-')[1]);
    const oy = OYLAR.find(o => o.raqam === raqam);
    const depoJ = oy.depo.jami;
    const filJ = oy.filiallar.jami;
    return {
        turi: 'oy',
        nomi: `${oy.nomi} oyi`,
        oy,
        jami: {
            darsSoat: depoJ.soat + filJ.soat,
            reja: depoJ.reja + filJ.reja,
            fakt: depoJ.fakt + filJ.fakt,
            tatil: depoJ.tatil + filJ.tatil,
            boshqaSex: depoJ.boshqaSex + filJ.boshqaSex,
            kasal: depoJ.kasal + filJ.kasal,
            sababsiz: depoJ.sababsiz + filJ.sababsiz,
        },
        qatorlar: [
            { korxona: 'Asosiy depo', darsSoat: depoJ.soat, ...depoJ },
            ...oy.filiallar.qatorlar.map(f => ({ korxona: f.nomi, darsSoat: f.soat, ...f })),
        ],
    };
}

export default function TexnikHisobot() {
    const [davrId, setDavrId] = useState('yillik');
    const davr = useMemo(() => davrMalumoti(davrId), [davrId]);
    const j = davr.jami;

    // 12 oylik trend (reja vs fakt vs bajarilish %)
    const trendData = useMemo(() => OYLAR.map(oy => {
        const reja = oy.depo.jami.reja + oy.filiallar.jami.reja;
        const fakt = oy.depo.jami.fakt + oy.filiallar.jami.fakt;
        return { nomi: oy.nomi.slice(0, 3), Reja: reja, Fakt: fakt, 'Bajarilish %': foiz(fakt, reja) };
    }), []);

    const sabablarData = [
        { name: "Ta'til", value: j.tatil },
        { name: "Boshqa sexga o'tgan", value: j.boshqaSex },
        { name: 'Kasal', value: j.kasal },
        { name: 'Sababsiz kelmagan', value: j.sababsiz },
    ].filter(s => s.value > 0);

    const korxonaData = davr.qatorlar.map(q => ({
        nomi: q.korxona, Reja: q.reja, Fakt: q.fakt,
    }));

    const exportToExcel = () => {
        const wb = XLSX.utils.book_new();
        const jamlanma = davr.qatorlar.map((q, i) => ({
            '№': i + 1, 'Korxona': q.korxona, 'Dars soat': q.darsSoat,
            'Reja': q.reja, 'Fakt': q.fakt, "Bajarilish %": foiz(q.fakt, q.reja),
            "Ta'til": q.tatil, "Boshqa sexga o'tgan": q.boshqaSex,
            'Kasal': q.kasal, 'Sababsiz kelmagan': q.sababsiz,
        }));
        jamlanma.push({
            '№': '', 'Korxona': 'Jami', 'Dars soat': j.darsSoat, 'Reja': j.reja, 'Fakt': j.fakt,
            "Bajarilish %": foiz(j.fakt, j.reja), "Ta'til": j.tatil,
            "Boshqa sexga o'tgan": j.boshqaSex, 'Kasal': j.kasal, 'Sababsiz kelmagan': j.sababsiz,
        });
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(jamlanma), 'Jamlanma');

        if (davr.turi === 'oy') {
            const depoRows = davr.oy.depo.qatorlar.map((q, i) => ({
                '№': i + 1, 'Sex': q.sex, 'Predmet': q.predmet, 'Soat': q.soat,
                'Reja': q.reja, 'Fakt': q.fakt, "Ta'til": q.tatil,
                "Boshqa sexga o'tgan": q.boshqaSex, 'Kasal': q.kasal, 'Sababsiz': q.sababsiz,
            }));
            XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(depoRows), 'Asosiy depo');
        }
        XLSX.writeFile(wb, `Texnik_hisobot_${davr.nomi.replace(/\s+/g, '_')}.xlsx`);
    };

    return (
        <div className="space-y-6 animate-in fade-in zoom-in duration-500">
            {/* Sarlavha va boshqaruv */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold">Texnik mashg'ulotlar hisoboti — 2025</h1>
                    <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">
                        {data.meta.tashkilot} · Lokomotivlarga texnik xizmat ko'rsatish va ta'mirlash sexlari
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 px-3 py-2 border border-[hsl(var(--border))] rounded-lg bg-[hsl(var(--card))]">
                        <CalendarDays size={18} className="text-[hsl(var(--muted-foreground))]" />
                        <select
                            value={davrId}
                            onChange={e => setDavrId(e.target.value)}
                            className="bg-transparent outline-none text-sm font-medium cursor-pointer"
                        >
                            <optgroup label="Yillik">
                                <option value="yillik">2025 yil (Yillik)</option>
                            </optgroup>
                            <optgroup label="Choraklar">
                                {data.choraklar.map(ch => (
                                    <option key={ch.raqam} value={`chorak-${ch.raqam}`}>{ch.raqam}-chorak</option>
                                ))}
                            </optgroup>
                            <optgroup label="Oylar">
                                {OYLAR.map(oy => (
                                    <option key={oy.raqam} value={`oy-${oy.raqam}`}>{oy.nomi}</option>
                                ))}
                            </optgroup>
                        </select>
                    </div>
                    <button
                        onClick={exportToExcel}
                        className="flex items-center gap-2 px-4 py-2 bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] rounded-lg hover:opacity-90 transition-opacity text-sm"
                    >
                        <Download size={18} /> Excel
                    </button>
                </div>
            </div>

            {/* KPI kartalar */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <KPICard title="Dars soatlari" value={j.darsSoat} subtext={`${davr.nomi} davomida o'tilgan`} icon={Clock} color="text-blue-500" />
                <KPICard title="Qatnashuvchilar (Reja)" value={j.reja} subtext="Rejalashtirilgan qatnashuvchilar" icon={Users} color="text-violet-500" />
                <KPICard title="Qatnashuvchilar (Fakt)" value={j.fakt} subtext="Amalda qatnashganlar" icon={TrendingUp} color="text-green-500" />
                <KPICard title="Bajarilish" value={`${foiz(j.fakt, j.reja)}%`} subtext={`Kelmagan: ${j.reja - j.fakt} nafar`} icon={Percent} color={foiz(j.fakt, j.reja) >= 80 ? 'text-green-500' : 'text-yellow-500'} />
            </div>

            {/* Grafiklar */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-xl p-6 shadow-sm">
                    <h3 className="text-lg font-bold mb-4">Oylik dinamika: Reja va Fakt</h3>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={trendData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                <XAxis dataKey="nomi" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                                <YAxis yAxisId="soni" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                                <YAxis yAxisId="foiz" orientation="right" domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={12} unit="%" />
                                <Tooltip {...chartTooltipStyle} />
                                <Legend />
                                <Bar yAxisId="soni" dataKey="Reja" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                                <Bar yAxisId="soni" dataKey="Fakt" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                <Line yAxisId="foiz" type="monotone" dataKey="Bajarilish %" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-xl p-6 shadow-sm">
                    <h3 className="text-lg font-bold mb-4">Kelmaslik sabablari ({davr.nomi})</h3>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={sabablarData} cx="50%" cy="45%" innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value">
                                    {sabablarData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={SABAB_RANGLAR[index % SABAB_RANGLAR.length]} />
                                    ))}
                                </Pie>
                                <Tooltip {...chartTooltipStyle} />
                                <Legend verticalAlign="bottom" height={60} wrapperStyle={{ fontSize: 12 }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Korxonalar taqqoslash */}
            <div className="bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-xl p-6 shadow-sm">
                <h3 className="text-lg font-bold mb-4">Korxonalar kesimida ({davr.nomi})</h3>
                <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={korxonaData} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                            <YAxis type="category" dataKey="nomi" width={100} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                            <Tooltip {...chartTooltipStyle} />
                            <Legend />
                            <Bar dataKey="Reja" fill="#94a3b8" radius={[0, 4, 4, 0]} barSize={14} />
                            <Bar dataKey="Fakt" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={14} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Jamlanma jadval */}
            <div className="bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-[hsl(var(--border))]">
                    <h3 className="text-lg font-bold">Jamlanma jadval — {davr.nomi}</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-center">
                        <thead className="text-xs uppercase bg-[hsl(var(--secondary))] text-[hsl(var(--muted-foreground))] font-semibold">
                            <tr>
                                <th className="px-4 py-3 text-left">№</th>
                                <th className="px-4 py-3 text-left">Korxona</th>
                                <th className="px-4 py-3">Dars, soat</th>
                                <th className="px-4 py-3">Reja</th>
                                <th className="px-4 py-3 text-green-600">Fakt</th>
                                <th className="px-4 py-3">Bajarilish %</th>
                                <th className="px-4 py-3 border-l border-[hsl(var(--border))]">Ta'til</th>
                                <th className="px-4 py-3">Boshqa sexga o'tgan</th>
                                <th className="px-4 py-3">Kasal</th>
                                <th className="px-4 py-3 text-red-600">Sababsiz</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[hsl(var(--border))]">
                            {davr.qatorlar.map((q, i) => (
                                <tr key={q.korxona} className="hover:bg-[hsl(var(--secondary))] transition-colors">
                                    <td className="px-4 py-3 text-left font-medium">{i + 1}</td>
                                    <td className="px-4 py-3 text-left font-medium">{q.korxona}</td>
                                    <td className="px-4 py-3">{q.darsSoat}</td>
                                    <td className="px-4 py-3">{q.reja}</td>
                                    <td className="px-4 py-3 text-green-600 dark:text-green-400 font-semibold">{q.fakt}</td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${foiz(q.fakt, q.reja) >= 80 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'}`}>
                                            {foiz(q.fakt, q.reja)}%
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 border-l border-[hsl(var(--border))]">{q.tatil}</td>
                                    <td className="px-4 py-3">{q.boshqaSex}</td>
                                    <td className="px-4 py-3">{q.kasal}</td>
                                    <td className="px-4 py-3 text-red-600 dark:text-red-400">{q.sababsiz}</td>
                                </tr>
                            ))}
                            <tr className="bg-[hsl(var(--secondary)/0.5)] font-bold">
                                <td className="px-4 py-3" />
                                <td className="px-4 py-3 text-left">Jami</td>
                                <td className="px-4 py-3">{j.darsSoat}</td>
                                <td className="px-4 py-3">{j.reja}</td>
                                <td className="px-4 py-3 text-green-600 dark:text-green-400">{j.fakt}</td>
                                <td className="px-4 py-3">{foiz(j.fakt, j.reja)}%</td>
                                <td className="px-4 py-3 border-l border-[hsl(var(--border))]">{j.tatil}</td>
                                <td className="px-4 py-3">{j.boshqaSex}</td>
                                <td className="px-4 py-3">{j.kasal}</td>
                                <td className="px-4 py-3 text-red-600 dark:text-red-400">{j.sababsiz}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Oy tanlanganda: Asosiy depo sexlari bo'yicha batafsil jadval */}
            {davr.turi === 'oy' && (
                <div className="bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-xl shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-[hsl(var(--border))]">
                        <h3 className="text-lg font-bold">Asosiy depo — sexlar kesimida ({davr.nomi})</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-center">
                            <thead className="text-xs uppercase bg-[hsl(var(--secondary))] text-[hsl(var(--muted-foreground))] font-semibold">
                                <tr>
                                    <th className="px-4 py-3 text-left">№</th>
                                    <th className="px-4 py-3">Sex</th>
                                    <th className="px-4 py-3 text-left">Predmet nomi</th>
                                    <th className="px-4 py-3">Soat</th>
                                    <th className="px-4 py-3">Reja</th>
                                    <th className="px-4 py-3 text-green-600">Fakt</th>
                                    <th className="px-4 py-3 border-l border-[hsl(var(--border))]">Ta'til</th>
                                    <th className="px-4 py-3">Boshqa sex</th>
                                    <th className="px-4 py-3">Kasal</th>
                                    <th className="px-4 py-3 text-red-600">Sababsiz</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[hsl(var(--border))]">
                                {davr.oy.depo.qatorlar.map((q, i) => (
                                    <tr key={i} className="hover:bg-[hsl(var(--secondary))] transition-colors">
                                        <td className="px-4 py-3 text-left font-medium">{i + 1}</td>
                                        <td className="px-4 py-3">{q.sex || '—'}</td>
                                        <td className="px-4 py-3 text-left">{q.predmet}</td>
                                        <td className="px-4 py-3">{q.soat}</td>
                                        <td className="px-4 py-3">{q.reja}</td>
                                        <td className="px-4 py-3 text-green-600 dark:text-green-400">{q.fakt}</td>
                                        <td className="px-4 py-3 border-l border-[hsl(var(--border))]">{q.tatil}</td>
                                        <td className="px-4 py-3">{q.boshqaSex}</td>
                                        <td className="px-4 py-3">{q.kasal}</td>
                                        <td className="px-4 py-3 text-red-600 dark:text-red-400">{q.sababsiz}</td>
                                    </tr>
                                ))}
                                <tr className="bg-[hsl(var(--secondary)/0.5)] font-bold">
                                    <td className="px-4 py-3 text-left" colSpan={3}>Jami</td>
                                    <td className="px-4 py-3">{davr.oy.depo.jami.soat}</td>
                                    <td className="px-4 py-3">{davr.oy.depo.jami.reja}</td>
                                    <td className="px-4 py-3 text-green-600 dark:text-green-400">{davr.oy.depo.jami.fakt}</td>
                                    <td className="px-4 py-3 border-l border-[hsl(var(--border))]">{davr.oy.depo.jami.tatil}</td>
                                    <td className="px-4 py-3">{davr.oy.depo.jami.boshqaSex}</td>
                                    <td className="px-4 py-3">{davr.oy.depo.jami.kasal}</td>
                                    <td className="px-4 py-3 text-red-600 dark:text-red-400">{davr.oy.depo.jami.sababsiz}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Oy tanlanganda: Filiallar jadvali */}
            {davr.turi === 'oy' && (
                <div className="bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-xl shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-[hsl(var(--border))]">
                        <h3 className="text-lg font-bold">Filiallar ({davr.nomi})</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-center">
                            <thead className="text-xs uppercase bg-[hsl(var(--secondary))] text-[hsl(var(--muted-foreground))] font-semibold">
                                <tr>
                                    <th className="px-4 py-3 text-left">№</th>
                                    <th className="px-4 py-3 text-left">Filial</th>
                                    <th className="px-4 py-3">Sex</th>
                                    <th className="px-4 py-3">Soat</th>
                                    <th className="px-4 py-3">Reja</th>
                                    <th className="px-4 py-3 text-green-600">Fakt</th>
                                    <th className="px-4 py-3 border-l border-[hsl(var(--border))]">Ta'til</th>
                                    <th className="px-4 py-3">Boshqa sex</th>
                                    <th className="px-4 py-3">Kasal</th>
                                    <th className="px-4 py-3 text-red-600">Sababsiz</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[hsl(var(--border))]">
                                {davr.oy.filiallar.qatorlar.map((q, i) => (
                                    <tr key={i} className="hover:bg-[hsl(var(--secondary))] transition-colors">
                                        <td className="px-4 py-3 text-left font-medium">{i + 1}</td>
                                        <td className="px-4 py-3 text-left font-medium">{q.nomi}</td>
                                        <td className="px-4 py-3">{q.sex}</td>
                                        <td className="px-4 py-3">{q.soat}</td>
                                        <td className="px-4 py-3">{q.reja}</td>
                                        <td className="px-4 py-3 text-green-600 dark:text-green-400">{q.fakt}</td>
                                        <td className="px-4 py-3 border-l border-[hsl(var(--border))]">{q.tatil}</td>
                                        <td className="px-4 py-3">{q.boshqaSex}</td>
                                        <td className="px-4 py-3">{q.kasal}</td>
                                        <td className="px-4 py-3 text-red-600 dark:text-red-400">{q.sababsiz}</td>
                                    </tr>
                                ))}
                                <tr className="bg-[hsl(var(--secondary)/0.5)] font-bold">
                                    <td className="px-4 py-3 text-left" colSpan={3}>Jami</td>
                                    <td className="px-4 py-3">{davr.oy.filiallar.jami.soat}</td>
                                    <td className="px-4 py-3">{davr.oy.filiallar.jami.reja}</td>
                                    <td className="px-4 py-3 text-green-600 dark:text-green-400">{davr.oy.filiallar.jami.fakt}</td>
                                    <td className="px-4 py-3 border-l border-[hsl(var(--border))]">{davr.oy.filiallar.jami.tatil}</td>
                                    <td className="px-4 py-3">{davr.oy.filiallar.jami.boshqaSex}</td>
                                    <td className="px-4 py-3">{davr.oy.filiallar.jami.kasal}</td>
                                    <td className="px-4 py-3 text-red-600 dark:text-red-400">{davr.oy.filiallar.jami.sababsiz}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <p className="text-xs text-[hsl(var(--muted-foreground))] text-right">
                Ma'lumot manbasi: {data.meta.hisobot} · Mas'ul: {data.meta.masul}
            </p>
        </div>
    );
}

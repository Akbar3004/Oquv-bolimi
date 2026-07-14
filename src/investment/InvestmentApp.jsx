// ===== Investitsiya platformasi — asosiy qobiq va navigatsiya =====

import React, { useRef, useState } from 'react';
import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LayoutDashboard, Users, TrendingUp, Landmark, Database,
    Download, Upload, Sparkles, Trash2, ChevronDown,
} from 'lucide-react';
import { InvestStoreProvider, useInvest, buildDemoData } from './store';
import { Confirm, useToast } from './components/ui';

import InvestDashboard from './pages/InvestDashboard';
import Investors from './pages/Investors';
import InvestorDetail from './pages/InvestorDetail';
import Profits from './pages/Profits';

const NAV = [
    { to: '/investment', end: true, icon: LayoutDashboard, label: 'Asosiy oyna' },
    { to: '/investment/investors', end: false, icon: Users, label: 'Investorlar' },
    { to: '/investment/profits', end: true, icon: TrendingUp, label: 'Oylik foyda' },
];

export default function InvestmentApp() {
    return (
        <InvestStoreProvider>
            <div className="min-h-screen bg-[#05070d] text-slate-200 font-sans antialiased relative">
                <AmbientBackground />
                <div className="relative z-10 flex flex-col min-h-screen">
                    <TopBar />
                    <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6">
                        <Routes>
                            <Route path="/investment" element={<InvestDashboard />} />
                            <Route path="/investment/investors" element={<Investors />} />
                            <Route path="/investment/investors/:id" element={<InvestorDetail />} />
                            <Route path="/investment/profits" element={<Profits />} />
                            <Route path="*" element={<Navigate to="/investment" replace />} />
                        </Routes>
                    </main>
                    <footer className="py-5 text-center text-xs text-slate-600 border-t border-white/[0.04]">
                        Investitsiya boshqaruv platformasi · Ma'lumotlar qurilmangizda saqlanadi
                    </footer>
                </div>
            </div>
        </InvestStoreProvider>
    );
}

// Orqa fon: gradient nur dog'lari + nozik to'r
function AmbientBackground() {
    return (
        <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
            <div className="absolute -top-40 -left-32 w-[34rem] h-[34rem] rounded-full bg-emerald-500/[0.09] blur-[130px]" />
            <div className="absolute top-1/3 -right-40 w-[30rem] h-[30rem] rounded-full bg-blue-600/[0.09] blur-[130px]" />
            <div className="absolute -bottom-48 left-1/3 w-[28rem] h-[28rem] rounded-full bg-violet-600/[0.07] blur-[130px]" />
            <div
                className="absolute inset-0 opacity-[0.35]"
                style={{
                    backgroundImage:
                        'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)',
                    backgroundSize: '56px 56px',
                    maskImage: 'radial-gradient(ellipse 90% 65% at 50% 0%, black 25%, transparent 100%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 90% 65% at 50% 0%, black 25%, transparent 100%)',
                }}
            />
        </div>
    );
}

function TopBar() {
    return (
        <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#05070d]/80 backdrop-blur-2xl">
            <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-3">
                {/* Logo */}
                <NavLink to="/investment" className="flex items-center gap-2.5 group">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_12px_28px_-8px_rgba(16,185,129,0.55)] group-hover:scale-105 transition-transform duration-300">
                        <Landmark className="w-4.5 h-4.5 w-[18px] h-[18px]" />
                    </span>
                    <span className="hidden sm:block">
                        <span className="block text-[15px] font-bold text-white leading-tight tracking-tight">InvestHub</span>
                        <span className="block text-[10px] text-slate-500 leading-tight">Portfel boshqaruvi</span>
                    </span>
                </NavLink>

                {/* Navigatsiya */}
                <nav className="flex items-center gap-1 rounded-2xl bg-white/[0.04] border border-white/[0.07] p-1 backdrop-blur-xl">
                    {NAV.map((item) => (
                        <NavLink key={item.to} to={item.to} end={item.end}>
                            {({ isActive }) => (
                                <span
                                    className={`relative flex items-center gap-1.5 rounded-xl px-3 md:px-4 py-2 text-[13px] font-semibold transition-colors duration-200 ${
                                        isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                                    }`}
                                >
                                    {isActive && (
                                        <motion.span
                                            layoutId="nav-pill"
                                            className="absolute inset-0 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_10px_24px_-8px_rgba(16,185,129,0.5)]"
                                            transition={{ type: 'spring', bounce: 0.18, duration: 0.5 }}
                                        />
                                    )}
                                    <item.icon className="w-4 h-4 relative z-10" />
                                    <span className="relative z-10 hidden md:inline">{item.label}</span>
                                </span>
                            )}
                        </NavLink>
                    ))}
                </nav>

                <DataMenu />
            </div>
        </header>
    );
}

// Ma'lumotlar menyusi: JSON zaxira, tiklash, namuna, tozalash
function DataMenu() {
    const store = useInvest();
    const [open, setOpen] = useState(false);
    const [confirmReset, setConfirmReset] = useState(false);
    const fileRef = useRef(null);
    const [toastNode, toast] = useToast();

    const exportJson = () => {
        const data = { investors: store.investors, deposits: store.deposits, profits: store.profits };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `investitsiya-zaxira-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        setOpen(false);
        toast('Zaxira nusxa yuklab olindi');
    };

    const importJson = (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                store.importData(JSON.parse(reader.result));
                toast("Ma'lumotlar tiklandi");
            } catch {
                toast('Fayl formati noto\'g\'ri');
            }
        };
        reader.readAsText(file);
        setOpen(false);
    };

    return (
        <div className="relative">
            {toastNode}
            <button
                onClick={() => setOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-slate-400 bg-white/[0.04] border border-white/[0.07] hover:text-white hover:bg-white/[0.08] transition-colors"
            >
                <Database className="w-4 h-4" />
                <span className="hidden md:inline">Ma'lumotlar</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {open && (
                    <>
                        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                        <motion.div
                            initial={{ opacity: 0, y: 6, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 4, scale: 0.98 }}
                            transition={{ duration: 0.18 }}
                            className="absolute right-0 top-full mt-2 z-50 w-60 rounded-2xl border border-white/[0.1] bg-[#0d1424]/95 backdrop-blur-2xl shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] p-1.5"
                        >
                            <MenuItem icon={Download} label="Zaxira nusxa (JSON)" onClick={exportJson} />
                            <MenuItem icon={Upload} label="Zaxiradan tiklash" onClick={() => fileRef.current?.click()} />
                            <MenuItem
                                icon={Sparkles}
                                label="Namuna ma'lumotlar"
                                onClick={() => { store.importData(buildDemoData()); setOpen(false); toast('Namuna yuklandi'); }}
                            />
                            <div className="my-1 border-t border-white/[0.06]" />
                            <MenuItem icon={Trash2} label="Hammasini tozalash" danger onClick={() => { setOpen(false); setConfirmReset(true); }} />
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={importJson} />

            <Confirm
                open={confirmReset}
                onClose={() => setConfirmReset(false)}
                title="Barcha ma'lumotlarni tozalash"
                message="Barcha investorlar, depozitlar va foyda tarixi butunlay o'chiriladi. Avval zaxira nusxa olishni tavsiya qilamiz."
                confirmText="Tozalash"
                onConfirm={() => store.resetAll()}
            />
        </div>
    );
}

function MenuItem({ icon: Icon, label, onClick, danger }) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors ${
                danger ? 'text-rose-400 hover:bg-rose-500/12' : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
            }`}
        >
            <Icon className="w-4 h-4" /> {label}
        </button>
    );
}

// ===== Investitsiya platformasi — umumiy UI komponentlar =====

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle } from 'lucide-react';
import { accentOf, initials, fmtSom, formatMoneyInput, parseMoneyInput } from '../lib';

// Diagramma xromi — qorong'i fon uchun
export const CHART_INK = {
    grid: 'rgba(255,255,255,0.06)',
    axis: '#8b94a7',
    baseline: 'rgba(255,255,255,0.14)',
};

// Shisha (glassmorphism) karta — 3D soya + ichki yorug' chiziq
export function Glass({ className = '', children, ...rest }) {
    return (
        <div
            className={
                'relative rounded-2xl border border-white/[0.07] bg-[#0c1322]/75 backdrop-blur-2xl ' +
                'shadow-[0_24px_70px_-24px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)] ' +
                className
            }
            {...rest}
        >
            {children}
        </div>
    );
}

// Statistika kartasi (asosiy oynadagi KPI)
export function StatCard({ title, value, sub, icon: Icon, gradient, glow, delay = 0 }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
        >
            <Glass className="p-5 overflow-hidden group hover:border-white/[0.14] transition-colors duration-300">
                {/* 3D nur effekti */}
                <div
                    className="absolute -top-16 -right-16 w-40 h-40 rounded-full blur-3xl opacity-25 group-hover:opacity-40 transition-opacity duration-500 pointer-events-none"
                    style={{ background: glow }}
                />
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-[13px] font-medium text-slate-400">{title}</p>
                        <p className="mt-2 text-lg md:text-xl xl:text-[21px] font-bold text-white tracking-tight [font-variant-numeric:tabular-nums] break-words leading-snug">
                            {value}
                        </p>
                        {sub && <p className="mt-1.5 text-xs text-slate-500">{sub}</p>}
                    </div>
                    <div
                        className="shrink-0 w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_10px_24px_-8px_var(--glow)]"
                        style={{ background: `linear-gradient(145deg, ${gradient[0]}, ${gradient[1]})`, '--glow': glow }}
                    >
                        <Icon className="w-5 h-5" strokeWidth={2.2} />
                    </div>
                </div>
            </Glass>
        </motion.div>
    );
}

// Investor avatari — indeksga bog'langan gradient
export function Avatar({ name, index, size = 'md' }) {
    const acc = accentOf(index);
    const cls = size === 'lg' ? 'w-14 h-14 text-lg rounded-2xl' : size === 'sm' ? 'w-8 h-8 text-[11px] rounded-lg' : 'w-11 h-11 text-sm rounded-xl';
    return (
        <div
            className={`${cls} shrink-0 flex items-center justify-center font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_12px_28px_-10px_var(--glow)]`}
            style={{ background: `linear-gradient(145deg, ${acc.from}, ${acc.to})`, '--glow': acc.glow }}
        >
            {initials(name)}
        </div>
    );
}

// Tugmalar
export function Btn({ variant = 'primary', className = '', children, ...rest }) {
    const base =
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 ' +
        'disabled:opacity-40 disabled:pointer-events-none active:scale-[0.97] ';
    const variants = {
        primary:
            'text-white bg-gradient-to-br from-emerald-500 to-teal-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_12px_28px_-10px_rgba(16,185,129,0.5)] hover:brightness-110',
        ghost:
            'text-slate-300 bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.09] hover:text-white',
        danger:
            'text-rose-300 bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20',
    };
    return (
        <button className={base + variants[variant] + ' ' + className} {...rest}>
            {children}
        </button>
    );
}

// Forma maydoni
export function Field({ label, children, hint }) {
    return (
        <label className="block">
            <span className="block text-[13px] font-medium text-slate-400 mb-1.5">{label}</span>
            {children}
            {hint && <span className="block mt-1 text-xs text-slate-500">{hint}</span>}
        </label>
    );
}

export const inputCls =
    'w-full rounded-xl bg-white/[0.05] border border-white/[0.09] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 ' +
    'outline-none focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/15 transition-all [color-scheme:dark]';

// Pul kiritish — yozish paytida "12 500 000" ko'rinishida formatlanadi
export function MoneyInput({ value, onChange, placeholder = '0', autoFocus }) {
    return (
        <div className="relative">
            <input
                type="text"
                inputMode="numeric"
                autoFocus={autoFocus}
                className={inputCls + ' pr-14 [font-variant-numeric:tabular-nums]'}
                placeholder={placeholder}
                value={value ? formatMoneyInput(value) : ''}
                onChange={(e) => onChange(parseMoneyInput(e.target.value))}
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500">
                so'm
            </span>
        </div>
    );
}

// Modal oyna
export function Modal({ open, onClose, title, icon: Icon, children, wide = false }) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
                    onMouseDown={(e) => e.target === e.currentTarget && onClose()}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.94, y: 18 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 10 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className={`relative w-full ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-2xl border border-white/[0.1] bg-[#0d1424] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.07)] max-h-[90vh] overflow-y-auto`}
                    >
                        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.06] bg-[#0d1424]/95 backdrop-blur-xl rounded-t-2xl">
                            <div className="flex items-center gap-2.5">
                                {Icon && (
                                    <span className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                                        <Icon className="w-4 h-4" />
                                    </span>
                                )}
                                <h3 className="text-[15px] font-bold text-white">{title}</h3>
                            </div>
                            <button
                                onClick={onClose}
                                className="w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] flex items-center justify-center transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-5">{children}</div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

// Tasdiqlash oynasi
export function Confirm({ open, onClose, onConfirm, title, message, confirmText = "O'chirish" }) {
    return (
        <Modal open={open} onClose={onClose} title={title} icon={AlertTriangle}>
            <p className="text-sm text-slate-400 leading-relaxed">{message}</p>
            <div className="mt-5 flex justify-end gap-2">
                <Btn variant="ghost" onClick={onClose}>Bekor qilish</Btn>
                <Btn variant="danger" onClick={() => { onConfirm(); onClose(); }}>{confirmText}</Btn>
            </div>
        </Modal>
    );
}

// Bo'sh holat
export function EmptyState({ icon: Icon, title, message, action }) {
    return (
        <Glass className="p-10 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-slate-500 mb-4">
                <Icon className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-white">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-500 max-w-sm">{message}</p>
            {action && <div className="mt-5">{action}</div>}
        </Glass>
    );
}

// Recharts uchun shisha tooltip
export function ChartTip({ active, payload, label, labelFormatter }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="rounded-xl border border-white/[0.12] bg-[#0d1424]/95 backdrop-blur-xl px-3.5 py-2.5 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9)]">
            <p className="text-xs font-semibold text-slate-300 mb-1.5">
                {labelFormatter ? labelFormatter(label) : label}
            </p>
            {payload.map((p) => (
                <div key={p.dataKey} className="flex items-center gap-2 text-xs py-0.5">
                    <span className="w-2.5 h-2.5 rounded-[4px]" style={{ background: p.color || p.fill }} />
                    <span className="text-slate-400">{p.name}:</span>
                    <span className="font-semibold text-white [font-variant-numeric:tabular-nums]">
                        {fmtSom(p.value)}
                    </span>
                </div>
            ))}
        </div>
    );
}

// Sarlavha bloki
export function PageHead({ title, subtitle, children }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
                <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
            </div>
            {children && <div className="flex items-center gap-2">{children}</div>}
        </div>
    );
}

// Kichik yorliq (badge)
export function Tag({ tone = 'emerald', children }) {
    const tones = {
        emerald: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/25',
        blue: 'bg-blue-500/12 text-blue-400 border-blue-500/25',
        amber: 'bg-amber-500/12 text-amber-400 border-amber-500/25',
        slate: 'bg-white/[0.05] text-slate-400 border-white/[0.09]',
    };
    return (
        <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${tones[tone]}`}>
            {children}
        </span>
    );
}

// Toast xabari (oddiy, lokal holatli)
export function useToast() {
    const [toast, setToast] = useState(null);
    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 2600);
        return () => clearTimeout(t);
    }, [toast]);

    const node = (
        <AnimatePresence>
            {toast && (
                <motion.div
                    initial={{ opacity: 0, y: 16, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.97 }}
                    className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] rounded-xl border border-emerald-400/25 bg-[#0d1424]/95 backdrop-blur-xl px-4 py-2.5 text-sm font-medium text-emerald-300 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.9)]"
                >
                    {toast}
                </motion.div>
            )}
        </AnimatePresence>
    );
    return [node, setToast];
}

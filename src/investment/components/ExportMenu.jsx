// ===== Hisobot eksport menyusi (Excel / PDF) =====

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileDown, FileSpreadsheet, FileText, ChevronDown } from 'lucide-react';
import { Btn } from './ui';

export default function ExportMenu({ onExcel, onPdf, label = 'Hisobot' }) {
    const [open, setOpen] = useState(false);

    const run = (fn) => () => {
        setOpen(false);
        fn();
    };

    return (
        <div className="relative">
            <Btn variant="ghost" onClick={() => setOpen((v) => !v)}>
                <FileDown className="w-4 h-4" />
                <span className="hidden sm:inline">{label}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
            </Btn>
            <AnimatePresence>
                {open && (
                    <>
                        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                        <motion.div
                            initial={{ opacity: 0, y: 6, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 4, scale: 0.98 }}
                            transition={{ duration: 0.18 }}
                            className="absolute right-0 top-full mt-2 z-50 w-56 rounded-2xl border border-white/[0.1] bg-[#0d1424]/95 backdrop-blur-2xl shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] p-1.5"
                        >
                            <button
                                onClick={run(onExcel)}
                                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white transition-colors"
                            >
                                <FileSpreadsheet className="w-4 h-4 text-emerald-400" /> Excel yuklab olish (.xlsx)
                            </button>
                            <button
                                onClick={run(onPdf)}
                                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white transition-colors"
                            >
                                <FileText className="w-4 h-4 text-rose-400" /> PDF yuklab olish (.pdf)
                            </button>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}

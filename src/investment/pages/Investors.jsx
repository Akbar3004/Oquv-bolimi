// ===== Investorlar — kartalar ro'yxati, qo'shish va summa kiritish =====

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserPlus, Users, Wallet, TrendingUp, ArrowUpRight, ArrowDownLeft, ChevronRight, Phone, PiggyBank } from 'lucide-react';
import { useInvest, useInvestorStats } from '../store';
import { fmtMoney, fmtSom, fmtPct, accentOf, todayISO } from '../lib';
import { Glass, Btn, Modal, Field, MoneyInput, inputCls, EmptyState, Avatar, PageHead, Tag, useToast } from '../components/ui';

export default function Investors() {
    const stats = useInvestorStats();
    const navigate = useNavigate();
    const [toastNode, toast] = useToast();

    const [addOpen, setAddOpen] = useState(false);
    const [depositFor, setDepositFor] = useState(null); // investor stat obyekti
    const [withdrawFor, setWithdrawFor] = useState(null);

    return (
        <div className="space-y-6">
            {toastNode}
            <PageHead
                title="Investorlar"
                subtitle="Har bir investorning shaxsiy kartasi va hisoblari"
            >
                <Btn onClick={() => setAddOpen(true)}>
                    <UserPlus className="w-4 h-4" /> Investor qo'shish
                </Btn>
            </PageHead>

            {stats.length === 0 ? (
                <EmptyState
                    icon={Users}
                    title="Hali investorlar yo'q"
                    message="Birinchi investorni qo'shing — so'ng uning boshlang'ich summasini kiritasiz."
                    action={<Btn onClick={() => setAddOpen(true)}><UserPlus className="w-4 h-4" /> Investor qo'shish</Btn>}
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {stats.map((s, i) => (
                        <InvestorCard
                            key={s.id}
                            stat={s}
                            delay={i * 0.05}
                            onOpen={() => navigate(`/investment/investors/${s.id}`)}
                            onDeposit={() => setDepositFor(s)}
                            onWithdraw={() => setWithdrawFor(s)}
                        />
                    ))}
                </div>
            )}

            <AddInvestorModal
                open={addOpen}
                onClose={() => setAddOpen(false)}
                onSaved={(inv) => { toast(`${inv.name} qo'shildi`); }}
            />
            <AddDepositModal
                investor={depositFor}
                onClose={() => setDepositFor(null)}
                onSaved={(name) => toast(`${name} hisobiga summa kiritildi`)}
            />
            <WithdrawModal
                investor={withdrawFor}
                onClose={() => setWithdrawFor(null)}
                onSaved={(name) => toast(`${name} hisobidan pul yechildi`)}
            />
        </div>
    );
}

// Shaxsiy investor kartasi — premium bank kartasi uslubida
function InvestorCard({ stat, delay, onOpen, onDeposit, onWithdraw }) {
    const acc = accentOf(stat.index);
    return (
        <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
        >
            <Glass className="p-5 overflow-hidden group hover:border-white/[0.15] hover:-translate-y-1 transition-all duration-300 cursor-pointer" onClick={onOpen}>
                {/* Orqa fon nuri */}
                <div
                    className="absolute -top-20 -right-20 w-52 h-52 rounded-full blur-3xl opacity-20 group-hover:opacity-35 transition-opacity duration-500 pointer-events-none"
                    style={{ background: acc.glow }}
                />

                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={stat.name} index={stat.index} />
                        <div className="min-w-0">
                            <p className="font-bold text-white truncate">{stat.name}</p>
                            {stat.phone ? (
                                <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                    <Phone className="w-3 h-3" /> {stat.phone}
                                </p>
                            ) : (
                                <p className="text-[11px] text-slate-600 mt-0.5">Investor</p>
                            )}
                        </div>
                    </div>
                    <Tag tone="slate">{fmtPct(stat.sharePct, 1)} ulush</Tag>
                </div>

                {/* Balans */}
                <div className="mt-5">
                    <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Umumiy balans</p>
                    <p className="mt-1 text-xl font-bold text-white [font-variant-numeric:tabular-nums]">
                        {fmtSom(stat.balance)}
                    </p>
                </div>

                {/* Ulush chizig'i */}
                <div className="mt-3 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${Math.min(100, stat.sharePct)}%`, background: `linear-gradient(90deg, ${acc.from}, ${acc.to})` }}
                    />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                    <MiniStat icon={Wallet} label="Kiritilgan" value={fmtMoney(stat.deposited)} />
                    <MiniStat icon={PiggyBank} label="Qo'shimcha" value={fmtMoney(stat.additional)} />
                    <MiniStat icon={ArrowDownLeft} label="Yechilgan" value={stat.withdrawn ? `-${fmtMoney(stat.withdrawn)}` : '0'} danger={stat.withdrawn > 0} />
                    <MiniStat icon={TrendingUp} label="Foyda" value={`+${fmtMoney(stat.profit)}`} accent />
                </div>

                <div className="mt-4 flex gap-2" onClick={(e) => e.stopPropagation()}>
                    <Btn className="flex-1 !py-2 text-[13px]" onClick={onDeposit}>
                        <ArrowUpRight className="w-4 h-4" /> Kiritish
                    </Btn>
                    <Btn variant="danger" className="!py-2 !px-3 text-[13px]" onClick={onWithdraw} title="Pul yechish">
                        <ArrowDownLeft className="w-4 h-4" />
                    </Btn>
                    <Link to={`/investment/investors/${stat.id}`} className="flex-1">
                        <Btn variant="ghost" className="w-full !py-2 text-[13px]">
                            Karta <ChevronRight className="w-4 h-4" />
                        </Btn>
                    </Link>
                </div>
            </Glass>
        </motion.div>
    );
}

function MiniStat({ icon: Icon, label, value, accent, danger }) {
    const tone = accent ? 'text-emerald-400' : danger ? 'text-rose-400' : 'text-white';
    return (
        <div className="rounded-xl bg-white/[0.035] border border-white/[0.06] px-2 py-2.5">
            <Icon className={`w-3.5 h-3.5 mx-auto mb-1 ${accent ? 'text-emerald-400' : danger ? 'text-rose-400' : 'text-slate-500'}`} />
            <p className={`text-[12px] font-bold [font-variant-numeric:tabular-nums] truncate ${tone}`}>{value}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">{label}</p>
        </div>
    );
}

// --- Investor qo'shish modali (ixtiyoriy boshlang'ich summa bilan) ---
export function AddInvestorModal({ open, onClose, onSaved }) {
    const store = useInvest();
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [amount, setAmount] = useState(0);
    const [date, setDate] = useState(todayISO());

    const reset = () => { setName(''); setPhone(''); setAmount(0); setDate(todayISO()); };

    const submit = (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        const inv = store.addInvestor({ name, phone });
        if (amount > 0) {
            store.addDeposit({ investorId: inv.id, amount, date, type: 'initial' });
        }
        onSaved?.(inv);
        reset();
        onClose();
    };

    return (
        <Modal open={open} onClose={onClose} title="Yangi investor" icon={UserPlus}>
            <form onSubmit={submit} className="space-y-4">
                <Field label="Ism-familiya *">
                    <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Masalan: Akbarbek Nazirov" autoFocus required />
                </Field>
                <Field label="Telefon (ixtiyoriy)">
                    <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998 90 123 45 67" />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Boshlang'ich summa">
                        <MoneyInput value={amount} onChange={setAmount} />
                    </Field>
                    <Field label="Sana">
                        <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
                    </Field>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                    <Btn type="button" variant="ghost" onClick={onClose}>Bekor qilish</Btn>
                    <Btn type="submit" disabled={!name.trim()}>Saqlash</Btn>
                </div>
            </form>
        </Modal>
    );
}

// --- Pul yechish modali ---
export function WithdrawModal({ investor, onClose, onSaved }) {
    const store = useInvest();
    const [amount, setAmount] = useState(0);
    const [date, setDate] = useState(todayISO());
    const [note, setNote] = useState('');

    // investor — useInvestorStats() natijasidagi obyekt (balance mavjud)
    const maxAmount = investor?.balance || 0;
    const tooMuch = amount > maxAmount;

    const submit = (e) => {
        e.preventDefault();
        if (!investor || amount <= 0 || tooMuch) return;
        store.addWithdrawal({ investorId: investor.id, amount, date, note });
        onSaved?.(investor.name);
        setAmount(0);
        setNote('');
        onClose();
    };

    return (
        <Modal open={!!investor} onClose={onClose} title={investor ? `${investor.name} — pul yechish` : ''} icon={ArrowDownLeft}>
            <form onSubmit={submit} className="space-y-4">
                <div className="rounded-xl bg-white/[0.04] border border-white/[0.07] px-3.5 py-2.5 flex items-center justify-between text-sm">
                    <span className="text-slate-400">Mavjud balans</span>
                    <span className="font-bold text-white [font-variant-numeric:tabular-nums]">{fmtSom(maxAmount)}</span>
                </div>
                <Field label="Yechiladigan summa *">
                    <MoneyInput value={amount} onChange={setAmount} autoFocus />
                </Field>
                {tooMuch && (
                    <p className="text-xs font-medium text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5">
                        Summa mavjud balansdan ({fmtSom(maxAmount)}) oshib ketdi.
                    </p>
                )}
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Sana">
                        <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
                    </Field>
                    <Field label="Izoh (ixtiyoriy)">
                        <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Masalan: oylik foyda" />
                    </Field>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                    Eslatma: yechilgan summa shu oyidan boshlab investor kapitalidan ayiriladi va
                    keyingi oylardagi foyda taqsimotiga shunga mos ta'sir qiladi. Oldingi oylar tarixi o'zgarmaydi.
                </p>
                <div className="flex justify-end gap-2 pt-1">
                    <Btn type="button" variant="ghost" onClick={onClose}>Bekor qilish</Btn>
                    <Btn type="submit" variant="danger" disabled={amount <= 0 || tooMuch}>
                        <ArrowDownLeft className="w-4 h-4" /> Pul yechish
                    </Btn>
                </div>
            </form>
        </Modal>
    );
}

// --- Summa kiritish modali ---
export function AddDepositModal({ investor, onClose, onSaved }) {
    const store = useInvest();
    const [amount, setAmount] = useState(0);
    const [date, setDate] = useState(todayISO());
    const [type, setType] = useState('additional');

    const submit = (e) => {
        e.preventDefault();
        if (!investor || amount <= 0) return;
        store.addDeposit({ investorId: investor.id, amount, date, type });
        onSaved?.(investor.name);
        setAmount(0);
        setType('additional');
        onClose();
    };

    return (
        <Modal open={!!investor} onClose={onClose} title={investor ? `${investor.name} — summa kiritish` : ''} icon={ArrowUpRight}>
            <form onSubmit={submit} className="space-y-4">
                <Field label="Summa *">
                    <MoneyInput value={amount} onChange={setAmount} autoFocus />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Sana">
                        <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
                    </Field>
                    <Field label="Turi">
                        <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>
                            <option value="additional">Qo'shimcha</option>
                            <option value="initial">Boshlang'ich</option>
                        </select>
                    </Field>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                    Eslatma: bu summa kiritilgan oyidan boshlab foyda taqsimotida qatnashadi.
                    Oldingi oylar uchun saqlangan taqsimotlar o'zgarmaydi.
                </p>
                <div className="flex justify-end gap-2 pt-1">
                    <Btn type="button" variant="ghost" onClick={onClose}>Bekor qilish</Btn>
                    <Btn type="submit" disabled={amount <= 0}>Kiritish</Btn>
                </div>
            </form>
        </Modal>
    );
}

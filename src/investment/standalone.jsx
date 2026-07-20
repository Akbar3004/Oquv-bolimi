// ===== InvestHub — mustaqil (standalone) kirish nuqtasi =====
// Bitta HTML faylga jamlangan build uchun: `npm run build:invest`
// MemoryRouter ishlatiladi — fayl istalgan manzildan ochilganda ham ishlaydi.

import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import '../index.css';
import InvestmentApp from './InvestmentApp';

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <MemoryRouter initialEntries={['/investment']}>
            <InvestmentApp />
        </MemoryRouter>
    </StrictMode>
);

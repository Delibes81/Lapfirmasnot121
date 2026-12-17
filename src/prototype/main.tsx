// Entrada del prototipo de pantallas (sin Supabase). Abrir /prototype.html#salas
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Prototype from './Prototype';
import '../index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Prototype />
  </StrictMode>
);

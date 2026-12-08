import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { CascaronBi } from '@/componentes/cascaron/cascaron-bi.componente';
import { ProveedorCarrito } from '@/contextos/carrito.contexto';

const fuentePrincipal = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--fuente-principal',
  display: 'swap',
});

const fuenteMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--fuente-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Elite Retail — Tienda Online y Panel Gerencial',
  description:
    'Plataforma empresarial de comercio electrónico, gestión operativa, analítica ejecutiva y reportería corporativa PDF/Excel de Elite Retail.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FAF8F5',
};

export default function LayoutRaiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${fuentePrincipal.variable} ${fuenteMono.variable}`}>
      <body className="font-sans antialiased bg-lienzo text-tinta-principal">
        <ProveedorCarrito>
          <CascaronBi>{children}</CascaronBi>
        </ProveedorCarrito>
      </body>
    </html>
  );
}

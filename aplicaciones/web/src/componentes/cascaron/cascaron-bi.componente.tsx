'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  Menu,
  Package,
  ReceiptText,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Table2,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { useCarrito } from '@/contextos/carrito.contexto';
import { DrawerCarrito } from '@/componentes/tienda/drawer-carrito.componente';

interface ElementoNav {
  ruta: string;
  etiqueta: string;
  etiquetaCorta: string;
  subtitulo: string;
  icono: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const RUTAS_ECOMMERCE: ElementoNav[] = [
  { ruta: '/', etiqueta: 'Tienda Online', etiquetaCorta: 'Tienda', subtitulo: 'Catálogo Oficial', icono: Store },
  { ruta: '/pedidos', etiqueta: 'Pedidos', etiquetaCorta: 'Pedidos', subtitulo: 'Órdenes y Comprobantes', icono: ReceiptText },
  { ruta: '/gestion', etiqueta: 'Gestión Operativa', etiquetaCorta: 'Gestión', subtitulo: 'Stock · Clientes', icono: Package },
];

const RUTAS_GERENCIALES: ElementoNav[] = [
  { ruta: '/bi', etiqueta: 'Dashboard Ejecutivo', etiquetaCorta: 'Dashboard', subtitulo: 'KPIs y Gráficos', icono: LayoutDashboard },
  { ruta: '/reportes', etiqueta: 'Centro de Reportes', etiquetaCorta: 'Reportes', subtitulo: 'PDF y Excel (.xlsx)', icono: FileSpreadsheet },
  { ruta: '/finanzas-marketing', etiqueta: 'Finanzas y Clientes', etiquetaCorta: 'Finanzas', subtitulo: 'Rentabilidad y RFM', icono: Briefcase },
  { ruta: '/estadistica', etiqueta: 'Analítica y Escenarios', etiquetaCorta: 'Analítica', subtitulo: 'Tendencias y What-If', icono: BarChart3 },
  { ruta: '/optimizacion', etiqueta: 'Optimización de Stock', etiquetaCorta: 'Stock', subtitulo: 'Asignación de Compras', icono: SlidersHorizontal },
  { ruta: '/explorador', etiqueta: 'Explorador de Datos', etiquetaCorta: 'Explorar', subtitulo: 'Consultas Dinámicas', icono: Table2 },
  { ruta: '/datos', etiqueta: 'Gobierno de Datos', etiquetaCorta: 'Datos', subtitulo: 'Calidad y Motor', icono: Database },
];

export function CascaronBi({ children }: { children: React.ReactNode }) {
  const rutaActual = usePathname();
  const { totalUnidades, abrirDrawer } = useCarrito();
  const [sidebarContraida, setSidebarContraida] = useState(false);
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  const esZonaGerencial = RUTAS_GERENCIALES.some((r) =>
    r.ruta === '/bi' ? rutaActual === '/bi' : rutaActual.startsWith(r.ruta)
  );

  const rutaActivaObj =
    [...RUTAS_ECOMMERCE, ...RUTAS_GERENCIALES].find((r) =>
      r.ruta === '/' || r.ruta === '/bi' ? rutaActual === r.ruta : rutaActual.startsWith(r.ruta)
    ) ?? RUTAS_ECOMMERCE[0];

  // --- MODO TIENDA E-COMMERCE (Portada /, /pedidos, /gestion) ---
  if (!esZonaGerencial) {
    return (
      <div className="flex min-h-[100dvh] w-full flex-col bg-lienzo">
        <header className="safe-area-top sticky top-0 z-30 border-b border-borde bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMenuMovilAbierto(true)}
                aria-label="Abrir menú"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-tinta-secundaria hover:bg-slate-100 md:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link href="/" className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-corporativo-600 text-sm font-bold text-white">
                  ER
                </div>
                <div>
                  <p className="text-sm font-bold leading-none tracking-tight text-tinta-principal sm:text-base">
                    Elite Retail
                  </p>
                  <p className="mt-0.5 text-[11px] text-tinta-suave">Comercio y Gestión</p>
                </div>
              </Link>
            </div>

            <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
              {RUTAS_ECOMMERCE.map((item) => {
                const activa = item.ruta === '/' ? rutaActual === '/' : rutaActual.startsWith(item.ruta);
                return (
                  <Link
                    key={item.ruta}
                    href={item.ruta}
                    className={clsx(
                      'inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors',
                      activa
                        ? 'bg-corporativo-50 text-corporativo-700'
                        : 'text-tinta-secundaria hover:bg-slate-50 hover:text-tinta-principal'
                    )}
                  >
                    {item.etiqueta}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <Link
                href="/bi"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-corporativo-200 bg-corporativo-50 px-3 text-xs font-semibold text-corporativo-700 transition-colors hover:bg-corporativo-100 sm:px-3.5 sm:text-sm"
              >
                <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} />
                <span>Panel Gerencial</span>
              </Link>

              <button
                type="button"
                onClick={abrirDrawer}
                aria-label="Abrir carrito de compras"
                className="relative inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-tinta-principal px-3 text-xs font-semibold text-white transition-transform hover:bg-slate-800 active:scale-[0.98] sm:px-3.5 sm:text-sm"
              >
                <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
                <span className="hidden sm:inline">Carrito</span>
                {totalUnidades > 0 && (
                  <span className="cifra-tabular inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-corporativo-600 px-1.5 text-[11px] font-bold text-white">
                    {totalUnidades}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {menuMovilAbierto && (
          <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menú principal">
            <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMenuMovilAbierto(false)} />
            <div className="panel-scroll fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl safe-area-top safe-area-bottom">
              <div className="flex h-16 items-center justify-between border-b border-borde px-4">
                <span className="text-sm font-bold text-tinta-principal">Elite Retail</span>
                <button
                  type="button"
                  onClick={() => setMenuMovilAbierto(false)}
                  aria-label="Cerrar menú"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-tinta-secundaria hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 p-3">
                <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-tinta-suave">
                  Tienda y Operaciones
                </p>
                {RUTAS_ECOMMERCE.map((item) => {
                  const Icono = item.icono;
                  return (
                    <Link
                      key={item.ruta}
                      href={item.ruta}
                      onClick={() => setMenuMovilAbierto(false)}
                      className="flex min-h-[46px] items-center gap-3 rounded-lg px-3 text-sm font-medium text-tinta-principal hover:bg-slate-50"
                    >
                      <Icono className="h-5 w-5 text-corporativo-600" strokeWidth={1.75} />
                      <span>{item.etiqueta}</span>
                    </Link>
                  );
                })}
                <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-tinta-suave">
                  Panel Gerencial
                </p>
                {RUTAS_GERENCIALES.map((item) => {
                  const Icono = item.icono;
                  return (
                    <Link
                      key={item.ruta}
                      href={item.ruta}
                      onClick={() => setMenuMovilAbierto(false)}
                      className="flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm text-tinta-secundaria hover:bg-slate-50"
                    >
                      <Icono className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
                      <span>{item.etiqueta}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-12">
          {children}
        </main>

        <nav
          aria-label="Navegación rápida móvil"
          className="safe-area-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-borde bg-white md:hidden"
        >
          {RUTAS_ECOMMERCE.map((item) => {
            const Icono = item.icono;
            const activa = item.ruta === '/' ? rutaActual === '/' : rutaActual.startsWith(item.ruta);
            return (
              <Link
                key={item.ruta}
                href={item.ruta}
                className={clsx(
                  'flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium',
                  activa ? 'text-corporativo-600' : 'text-tinta-suave'
                )}
              >
                <Icono className="h-5 w-5" strokeWidth={activa ? 2 : 1.75} />
                <span>{item.etiquetaCorta}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={abrirDrawer}
            className="relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium text-tinta-suave"
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
            <span>Carrito{totalUnidades > 0 ? ` (${totalUnidades})` : ''}</span>
          </button>
          <Link
            href="/bi"
            className="flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium text-corporativo-700"
          >
            <LayoutDashboard className="h-5 w-5" strokeWidth={1.75} />
            <span>Gerencial</span>
          </Link>
        </nav>

        <DrawerCarrito />
      </div>
    );
  }

  // --- MODO PANEL GERENCIAL ---
  return (
    <div className="flex min-h-[100dvh] w-full bg-lienzo">
      <aside
        aria-label="Navegación Panel Gerencial"
        className={clsx(
          'hidden lg:flex lg:flex-col lg:shrink-0 border-r border-borde bg-white transition-[width] duration-200',
          sidebarContraida ? 'lg:w-20' : 'lg:w-64'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-borde px-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-corporativo-600 text-sm font-bold text-white">
              ER
            </div>
            {!sidebarContraida && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-tinta-principal">
                  Elite Retail
                </p>
                <p className="truncate text-[11px] text-tinta-suave">Panel Gerencial</p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarContraida((v) => !v)}
            aria-label={sidebarContraida ? 'Expandir barra lateral' : 'Contraer barra lateral'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-tinta-suave hover:bg-slate-100 hover:text-tinta-principal"
          >
            {sidebarContraida ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <div className="border-b border-borde p-3">
          <Link
            href="/"
            className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-borde bg-slate-50 px-3 text-xs font-semibold text-tinta-principal transition-colors hover:bg-slate-100"
          >
            <Store className="h-4 w-4 text-corporativo-600" strokeWidth={1.75} />
            {!sidebarContraida && <span>Ir a Tienda Online</span>}
          </Link>
        </div>

        <nav className="panel-scroll flex-1 space-y-1 overflow-y-auto p-3">
          {RUTAS_GERENCIALES.map((item) => {
            const Icono = item.icono;
            const activa = item.ruta === '/bi' ? rutaActual === '/bi' : rutaActual.startsWith(item.ruta);
            return (
              <Link
                key={item.ruta}
                href={item.ruta}
                title={sidebarContraida ? `${item.etiqueta} — ${item.subtitulo}` : undefined}
                className={clsx(
                  'flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  activa
                    ? 'bg-corporativo-50 text-corporativo-700'
                    : 'text-tinta-secundaria hover:bg-slate-50 hover:text-tinta-principal'
                )}
              >
                <Icono
                  className={clsx('h-5 w-5 shrink-0', activa ? 'text-corporativo-600' : 'text-slate-400')}
                  strokeWidth={1.75}
                />
                {!sidebarContraida && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate leading-tight">{item.etiqueta}</p>
                    <p className="mt-0.5 text-[11px] font-normal text-tinta-suave">{item.subtitulo}</p>
                  </div>
                )}
              </Link>
            );
          })}
        </nav>

        {!sidebarContraida && (
          <div className="border-t border-borde p-4">
            <div className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-tinta-secundaria">
              <p className="font-semibold text-tinta-principal">Sincronización en vivo</p>
              <p className="mt-0.5">Conectado a ventas de tienda online y 20 sucursales.</p>
            </div>
          </div>
        )}
      </aside>

      {menuMovilAbierto && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú Gerencial">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMenuMovilAbierto(false)} />
          <div className="panel-scroll fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl safe-area-top safe-area-bottom">
            <div className="flex h-16 items-center justify-between border-b border-borde px-4">
              <span className="text-sm font-bold text-tinta-principal">Elite Retail · Gerencia</span>
              <button
                type="button"
                onClick={() => setMenuMovilAbierto(false)}
                aria-label="Cerrar menú"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-tinta-secundaria hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="border-b border-borde p-3">
              <Link
                href="/"
                onClick={() => setMenuMovilAbierto(false)}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-corporativo-600 px-3 text-sm font-semibold text-white"
              >
                <Store className="h-4 w-4" />
                Volver a Tienda Online
              </Link>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {RUTAS_GERENCIALES.map((item) => {
                const Icono = item.icono;
                const activa = item.ruta === '/bi' ? rutaActual === '/bi' : rutaActual.startsWith(item.ruta);
                return (
                  <Link
                    key={item.ruta}
                    href={item.ruta}
                    onClick={() => setMenuMovilAbierto(false)}
                    className={clsx(
                      'flex min-h-[46px] items-center gap-3 rounded-lg px-3 text-sm font-medium',
                      activa ? 'bg-corporativo-50 text-corporativo-700' : 'text-tinta-secundaria hover:bg-slate-50'
                    )}
                  >
                    <Icono className={clsx('h-5 w-5', activa ? 'text-corporativo-600' : 'text-slate-400')} strokeWidth={1.75} />
                    <div>
                      <p className="leading-tight">{item.etiqueta}</p>
                      <p className="text-[11px] font-normal text-tinta-suave">{item.subtitulo}</p>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="safe-area-top sticky top-0 z-30 flex h-16 items-center justify-between border-b border-borde bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuMovilAbierto(true)}
              aria-label="Abrir menú"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-tinta-secundaria hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-base font-bold tracking-tight text-tinta-principal sm:text-lg">
              {rutaActivaObj.etiqueta}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-borde bg-white px-3 text-xs font-semibold text-tinta-principal hover:bg-slate-50"
            >
              <Store className="h-3.5 w-3.5 text-corporativo-600" />
              <span>Tienda</span>
            </Link>
            <span className="hidden rounded-full border border-borde bg-slate-50 px-3 py-1 text-xs font-medium text-tinta-secundaria sm:inline-flex">
              {rutaActivaObj.subtitulo} · USD ($)
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-24 pt-5 sm:px-6 lg:pb-10 lg:pt-6">
          {children}
        </main>
      </div>

      <nav
        aria-label="Acceso rápido móvil gerencial"
        className="safe-area-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-borde bg-white lg:hidden"
      >
        <Link
          href="/"
          className="flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium text-corporativo-700"
        >
          <Store className="h-5 w-5" strokeWidth={1.75} />
          <span>Tienda</span>
        </Link>
        {RUTAS_GERENCIALES.slice(0, 4).map((item) => {
          const Icono = item.icono;
          const activa = item.ruta === '/bi' ? rutaActual === '/bi' : rutaActual.startsWith(item.ruta);
          return (
            <Link
              key={item.ruta}
              href={item.ruta}
              className={clsx(
                'flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium',
                activa ? 'text-corporativo-600' : 'text-tinta-suave'
              )}
            >
              <Icono className="h-5 w-5" strokeWidth={activa ? 2 : 1.75} />
              <span className="max-w-full truncate">{item.etiquetaCorta}</span>
            </Link>
          );
        })}
      </nav>

      <DrawerCarrito />
    </div>
  );
}

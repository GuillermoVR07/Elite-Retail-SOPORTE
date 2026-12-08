import { Module } from '@nestjs/common';
import { ConexionDwServicio } from './base-datos/conexion-dw.servicio';
import { AlmacenDatosControlador } from './modulos/almacen-datos/almacen-datos.controlador';
import { AlmacenDatosServicio } from './modulos/almacen-datos/almacen-datos.servicio';
import { EscenariosControlador } from './modulos/escenarios/escenarios.controlador';
import { EscenariosServicio } from './modulos/escenarios/escenarios.servicio';
import { EstadisticaControlador } from './modulos/estadistica/estadistica.controlador';
import { EstadisticaServicio } from './modulos/estadistica/estadistica.servicio';
import { ExploradorControlador } from './modulos/explorador/explorador.controlador';
import { ExploradorServicio } from './modulos/explorador/explorador.servicio';
import { FinanzasControlador } from './modulos/finanzas/finanzas.controlador';
import { FinanzasServicio } from './modulos/finanzas/finanzas.servicio';
import { MarketingControlador } from './modulos/marketing/marketing.controlador';
import { MarketingServicio } from './modulos/marketing/marketing.servicio';
import { OptimizacionControlador } from './modulos/optimizacion/optimizacion.controlador';
import { OptimizacionServicio } from './modulos/optimizacion/optimizacion.servicio';
import { ResumenEjecutivoControlador } from './modulos/resumen-ejecutivo/resumen-ejecutivo.controlador';
import { ResumenEjecutivoServicio } from './modulos/resumen-ejecutivo/resumen-ejecutivo.servicio';
import { SaludControlador } from './modulos/salud/salud.controlador';
import { TiendaControlador } from './modulos/ecommerce/tienda.controlador';
import { TiendaServicio } from './modulos/ecommerce/tienda.servicio';
import { ReportesControlador } from './modulos/reportes/reportes.controlador';
import { ReportesServicio } from './modulos/reportes/reportes.servicio';

@Module({
  controllers: [
    SaludControlador,
    TiendaControlador,
    ReportesControlador,
    ResumenEjecutivoControlador,
    AlmacenDatosControlador,
    EstadisticaControlador,
    EscenariosControlador,
    FinanzasControlador,
    MarketingControlador,
    OptimizacionControlador,
    ExploradorControlador,
  ],
  providers: [
    ConexionDwServicio,
    TiendaServicio,
    ReportesServicio,
    ResumenEjecutivoServicio,
    AlmacenDatosServicio,
    EstadisticaServicio,
    EscenariosServicio,
    FinanzasServicio,
    MarketingServicio,
    OptimizacionServicio,
    ExploradorServicio,
  ],
})
export class AppModulo {}

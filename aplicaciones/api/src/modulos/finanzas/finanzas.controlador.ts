import { Controller, Get, Query } from '@nestjs/common';
import {
  esquemaFiltrosGlobales,
  FiltrosGlobales,
  RespuestaFinanzas,
} from '@elite-retail/compartido';
import { TuberiaValidacionZod } from '../../comun/tuberia-zod.pipe';
import { FinanzasServicio } from './finanzas.servicio';

@Controller('finanzas')
export class FinanzasControlador {
  constructor(private readonly servicio: FinanzasServicio) {}

  @Get('resumen')
  obtenerResumen(
    @Query(new TuberiaValidacionZod(esquemaFiltrosGlobales)) filtros: FiltrosGlobales
  ): RespuestaFinanzas {
    return this.servicio.obtenerAnalisisFinanciero(filtros);
  }
}

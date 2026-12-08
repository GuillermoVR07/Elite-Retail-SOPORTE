import { Controller, Get, Query } from '@nestjs/common';
import {
  esquemaFiltrosGlobales,
  FiltrosGlobales,
  RespuestaResumenEjecutivo,
} from '@elite-retail/compartido';
import { TuberiaValidacionZod } from '../../comun/tuberia-zod.pipe';
import { ResumenEjecutivoServicio } from './resumen-ejecutivo.servicio';

@Controller('resumen-ejecutivo')
export class ResumenEjecutivoControlador {
  constructor(private readonly servicio: ResumenEjecutivoServicio) {}

  @Get()
  obtenerResumen(
    @Query(new TuberiaValidacionZod(esquemaFiltrosGlobales)) filtros: FiltrosGlobales
  ): RespuestaResumenEjecutivo {
    return this.servicio.obtenerResumen(filtros);
  }
}

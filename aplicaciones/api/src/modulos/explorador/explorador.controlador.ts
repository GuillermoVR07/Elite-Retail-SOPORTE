import { Controller, Get, Header, Query } from '@nestjs/common';
import {
  ConsultaExplorador,
  esquemaConsultaExplorador,
  RespuestaExplorador,
} from '@elite-retail/compartido';
import { TuberiaValidacionZod } from '../../comun/tuberia-zod.pipe';
import { ExploradorServicio } from './explorador.servicio';

@Controller('explorador')
export class ExploradorControlador {
  constructor(private readonly servicio: ExploradorServicio) {}

  @Get('consultar')
  consultar(
    @Query(new TuberiaValidacionZod(esquemaConsultaExplorador)) params: ConsultaExplorador
  ): RespuestaExplorador {
    return this.servicio.consultar(params);
  }

  @Get('exportar')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="elite-retail-reporte-olap.csv"')
  exportar(
    @Query(new TuberiaValidacionZod(esquemaConsultaExplorador)) params: ConsultaExplorador
  ): string {
    return this.servicio.exportarCsv(params);
  }
}

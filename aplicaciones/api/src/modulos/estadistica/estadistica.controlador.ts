import { Controller, Get } from '@nestjs/common';
import { RespuestaEstadistica } from '@elite-retail/compartido';
import { EstadisticaServicio } from './estadistica.servicio';

@Controller('estadistica')
export class EstadisticaControlador {
  constructor(private readonly servicio: EstadisticaServicio) {}

  @Get('eda')
  obtenerAnalisis(): RespuestaEstadistica {
    return this.servicio.obtenerAnalisisEstadistico();
  }
}

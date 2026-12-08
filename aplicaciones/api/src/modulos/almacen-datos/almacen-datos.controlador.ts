import { Controller, Get } from '@nestjs/common';
import { RespuestaAlmacenDatos } from '@elite-retail/compartido';
import { AlmacenDatosServicio } from './almacen-datos.servicio';

@Controller('almacen-datos')
export class AlmacenDatosControlador {
  constructor(private readonly servicio: AlmacenDatosServicio) {}

  @Get('resumen')
  obtenerResumen(): RespuestaAlmacenDatos {
    return this.servicio.obtenerResumen();
  }
}

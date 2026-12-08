import { Controller, Get } from '@nestjs/common';
import { RespuestaMarketing } from '@elite-retail/compartido';
import { MarketingServicio } from './marketing.servicio';

@Controller('marketing')
export class MarketingControlador {
  constructor(private readonly servicio: MarketingServicio) {}

  @Get('resumen')
  obtenerResumen(): RespuestaMarketing {
    return this.servicio.obtenerAnalisisMarketing();
  }
}

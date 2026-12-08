import { Body, Controller, Post } from '@nestjs/common';
import {
  esquemaParametrosOptimizacion,
  ParametrosOptimizacion,
  RespuestaOptimizacion,
} from '@elite-retail/compartido';
import { TuberiaValidacionZod } from '../../comun/tuberia-zod.pipe';
import { OptimizacionServicio } from './optimizacion.servicio';

@Controller('optimizacion')
export class OptimizacionControlador {
  constructor(private readonly servicio: OptimizacionServicio) {}

  @Post('resolver')
  resolver(
    @Body(new TuberiaValidacionZod(esquemaParametrosOptimizacion)) params: ParametrosOptimizacion
  ): RespuestaOptimizacion {
    return this.servicio.resolverOptimizacion(params);
  }
}

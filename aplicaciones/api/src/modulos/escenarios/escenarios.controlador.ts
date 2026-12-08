import { Body, Controller, Post } from '@nestjs/common';
import {
  EntradaSimulacionEscenario,
  esquemaSimulacionEscenario,
  RespuestaEscenarios,
} from '@elite-retail/compartido';
import { TuberiaValidacionZod } from '../../comun/tuberia-zod.pipe';
import { EscenariosServicio } from './escenarios.servicio';

@Controller('escenarios')
export class EscenariosControlador {
  constructor(private readonly servicio: EscenariosServicio) {}

  @Post('simular')
  simular(
    @Body(new TuberiaValidacionZod(esquemaSimulacionEscenario)) entrada: EntradaSimulacionEscenario
  ): RespuestaEscenarios {
    return this.servicio.simular(entrada);
  }
}

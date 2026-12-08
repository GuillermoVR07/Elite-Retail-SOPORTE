import { Controller, Get } from '@nestjs/common';
import { ConexionDwServicio } from '../../base-datos/conexion-dw.servicio';

@Controller('salud')
export class SaludControlador {
  constructor(private readonly dw: ConexionDwServicio) {}

  @Get()
  verificar(): { estado: string; motorDw: string; ventasCargadas: number; marcaTiempo: string } {
    const conteo = this.dw.consultarUno<{ total: number }>('SELECT COUNT(*) AS total FROM hechos_ventas');
    return {
      estado: 'operativo',
      motorDw: 'SQLite nativo (WAL)',
      ventasCargadas: conteo?.total ?? 0,
      marcaTiempo: new Date().toISOString(),
    };
  }
}

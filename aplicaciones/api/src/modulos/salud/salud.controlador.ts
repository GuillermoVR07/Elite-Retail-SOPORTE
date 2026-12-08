import { Controller, Get } from '@nestjs/common';
import { ConexionDwServicio } from '../../base-datos/conexion-dw.servicio';

@Controller('salud')
export class SaludControlador {
  constructor(private readonly dw: ConexionDwServicio) {}

  @Get()
  verificar(): { estado: string; motorDw: string; ventasCargadas: number; marcaTiempo: string } {
    const conteo = this.dw.consultarUno<{ total: number }>(
      'SELECT COALESCE(SUM(transacciones), 0) AS total FROM cubo_mensual_olap'
    );
    return {
      estado: 'operativo',
      motorDw: process.env.VERCEL ? 'SQLite nativo compacto (Vercel /tmp)' : 'SQLite nativo (WAL)',
      ventasCargadas: conteo?.total ?? 0,
      marcaTiempo: new Date().toISOString(),
    };
  }
}

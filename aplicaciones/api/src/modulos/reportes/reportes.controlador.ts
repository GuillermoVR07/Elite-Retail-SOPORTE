import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { esquemaSolicitudReporte, SolicitudReporte } from '@elite-retail/compartido';
import { TuberiaValidacionZod } from '../../comun/tuberia-zod.pipe';
import { ItemCatalogoReporte, ReportesServicio } from './reportes.servicio';

@Controller('reportes')
export class ReportesControlador {
  constructor(private readonly servicio: ReportesServicio) {}

  @Get('catalogo')
  obtenerCatalogo(): ItemCatalogoReporte[] {
    return this.servicio.obtenerCatalogo();
  }

  @Get('descargar')
  async descargar(
    @Query(new TuberiaValidacionZod(esquemaSolicitudReporte)) solicitud: SolicitudReporte,
    @Res() res: Response
  ): Promise<void> {
    const { buffer, nombreArchivo, tipoContenido } = await this.servicio.generarArchivo(solicitud);
    res.setHeader('Content-Type', tipoContenido);
    res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  }
}

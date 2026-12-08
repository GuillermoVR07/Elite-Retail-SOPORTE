import { BadRequestException, PipeTransform } from '@nestjs/common';
import { ZodSchema } from 'zod';

/**
 * Tubería global/local de validación estricta con Zod para NestJS.
 * Sanitiza y transforma query params y cuerpos JSON antes de que lleguen a la lógica de negocio.
 */
export class TuberiaValidacionZod implements PipeTransform {
  constructor(private readonly esquema: ZodSchema) {}

  transform(valor: unknown): unknown {
    const resultado = this.esquema.safeParse(valor);
    if (!resultado.success) {
      const detalles = resultado.error.issues.map((issue) => ({
        campo: issue.path.join('.') || 'entrada',
        mensaje: issue.message,
      }));
      throw new BadRequestException({
        mensaje: 'Parámetros de entrada inválidos según el esquema Zod.',
        errores: detalles,
      });
    }
    return resultado.data;
  }
}

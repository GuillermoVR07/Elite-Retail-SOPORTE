import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModulo } from './app.modulo';

async function iniciarServidor(): Promise<void> {
  const app = await NestFactory.create(AppModulo, {
    logger: ['error', 'warn', 'log'],
  });

  app.setGlobalPrefix('api/v1');

  // CORS controlado para desarrollo local y red universitaria LAN (móviles Android/iOS en la misma red)
  app.enableCors({
    origin: true,
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept'],
  });

  const puerto = Number(process.env.PUERTO_API ?? 4000);
  await app.listen(puerto, '0.0.0.0');
  console.log(`API BI Elite Retail escuchando en http://localhost:${puerto}/api/v1`);
}

iniciarServidor();

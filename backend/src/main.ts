import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
const cookieParser = require('cookie-parser');
import helmet from 'helmet';
import * as fs from 'fs';
import * as path from 'path';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  // Behind reverse proxy (Nginx)
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', 1);

  // Security Headers
  app.use(helmet());

  // Cookie Parser
  app.use(cookieParser());

  // CORS
  const allowedOrigin = process.env.ALLOWED_ORIGIN || 'http://localhost:3000';
  app.enableCors({
    origin: [allowedOrigin, 'http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Origin', 'Accept', 'X-Requested-With'],
  });

  // Global Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger OpenAPI Setup
  const config = new DocumentBuilder()
    .setTitle('SunsetHR API')
    .setDescription('SunsetHR Employee Register & Separation System API')
    .setVersion('1.0')
    .addCookieAuth('hr_access')
    .build();

  const document = SwaggerModule.createDocument(app, config);

  // Always generate openapi.json as build artifact
  try {
    const openApiPath = path.resolve(__dirname, '..', 'openapi.json');
    fs.writeFileSync(openApiPath, JSON.stringify(document, null, 2));
  } catch (err) {
    console.warn('Could not write openapi.json to disk:', err);
  }

  // Swagger UI in non-production
  if (process.env.NODE_ENV !== 'production') {
    SwaggerModule.setup('api/docs', app, document);
  }

  // Expose openapi.json route
  expressApp.get('/openapi.json', (req: any, res: any) => {
    res.json(document);
  });

  const port = process.env.PORT || 4050;
  await app.listen(port);
  console.log(`SunsetHR API server running on http://localhost:${port}`);
}

bootstrap();

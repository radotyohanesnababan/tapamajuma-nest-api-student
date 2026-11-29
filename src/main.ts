import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. Security Headers
  app.use(helmet());

  // 2. CORS (Izinkan Flutter/Web mengakses API)
  app.enableCors({
    origin: '*', // Di production, ganti dengan domain spesifik (misal: https://app.tapamajuma.com)
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // 3. Global Validation Pipe (Strict)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Buang field yang tidak ada di DTO
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // 4. Global Exception Filter
  app.useGlobalFilters(new AllExceptionsFilter());

  // 5. Swagger (Hanya aktif jika bukan production)
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Tapamajuma Student API')
      .setDescription('API mobile siswa — NestJS + Prisma, multi-tenant')
      .setVersion('1.0')
      .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'bearer')
      .addGlobalParameters({
        name: 'X-Tenant-Slug',
        in: 'header',
        required: true,
        description: 'Slug sekolah (contoh: dev, smpn1siborongborong)',
      })
      .build();
    const doc = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, doc);
  }

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
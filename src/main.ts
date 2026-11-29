import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, transformOptions: { enableImplicitConversion: true } }));

  const config = new DocumentBuilder()
    .setTitle('Tapamajuma Student API')
    .setDescription('API mobile siswa — NestJS + Prisma, multi-tenant')
    .setVersion('1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'bearer',
    )
    .addGlobalParameters({
      name: 'X-Tenant-Slug',
      in: 'header',
      required: true,
      description: 'Slug sekolah (contoh: dev, smpn1siborongborong)',
    })
    .build();
  const doc = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, doc);

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
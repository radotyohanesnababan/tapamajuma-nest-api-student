import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ActivitiesModule } from './activities/activities.module';
import { QuizzesModule } from './quizzes/quizzes.module';
import { ReflectionsModule } from './reflections/reflections.module';
import { CbtModule } from './cbt/cbt.module';
import { CertificatesModule } from './certificates/certificates.module';
import { AiModule } from './ai/ai.module';
import { PublicModule } from './public/public.module';
import { ThrottlerModule } from '@nestjs/throttler/dist/throttler.module';
import { ThrottlerGuard } from '@nestjs/throttler/dist/throttler.guard';
import { APP_GUARD } from '@nestjs/core/constants.js';

@Module({
  imports: [
    ThrottlerModule.forRoot([{
      ttl: 60000, // 60 detik
      limit: 100, // Maksimal 100 request per IP per menit (secara global)
    }]),
    PrismaModule, AuthModule, HealthModule, DashboardModule, ActivitiesModule, QuizzesModule, ReflectionsModule, CbtModule, CertificatesModule, AiModule, PublicModule],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard, // Terapkan rate limit ke seluruh endpoint
    },
  ],

})
export class AppModule {}

import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ActivitiesModule } from './activities/activities.module';

@Module({
  imports: [PrismaModule, AuthModule, HealthModule, DashboardModule, ActivitiesModule],
  controllers: [AppController],
  providers: [AppService],

})
export class AppModule {}

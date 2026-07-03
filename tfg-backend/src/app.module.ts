import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './common/database/database.module';
import { IamModule } from './modules/iam/iam.module';
import { VehiclesModule } from './modules/vehicles/vehicles.module';
import { WorkOrdersModule } from './modules/work-orders/work-orders-module';
import { FilesController } from './modules/files/files.controller';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { BullModule } from '@nestjs/bullmq';
import { ClientsModule } from './modules/clients/clients.module';
import { TeamModule } from './modules/team/team.module';
import { SettingsModule } from './modules/settings/settings.module';
import { SparePartsModule } from './modules/spare-parts/spare-parts.module';
import { QuotesModule } from './modules/quotes/quotes.module';
import { AppointmentsModule } from './modules/appointments/appointments.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD || undefined,
      },
    }),
    DatabaseModule,
    IamModule,
    VehiclesModule,
    WorkOrdersModule,
    NotificationsModule,
    DashboardModule,
    ClientsModule,
    TeamModule,
    SettingsModule,
    SparePartsModule,
    QuotesModule,
    AppointmentsModule,
  ],
  controllers: [FilesController],
})
export class AppModule {}

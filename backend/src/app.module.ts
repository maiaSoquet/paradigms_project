import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ConfigModule } from '@nestjs/config';
import { join } from 'node:path'; // Modern Node.js prefix standard
import { AuthModule } from './auth/auth.module';
import { PhotosModule } from './photos/photos.module';
import { PrismaService } from './prisma.service';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    PrometheusModule.register(),
    AuthModule,
    PhotosModule,
  ],
  providers: [PrismaService],
})
export class AppModule {}

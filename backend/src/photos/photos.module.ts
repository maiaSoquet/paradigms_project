import { Module } from '@nestjs/common';
import { PhotosService } from './photos.service';
import { PhotosController } from './photos.controller';
import { PrismaService } from '../prisma.service';
import { PassportModule } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { makeCounterProvider } from '@willsoto/nestjs-prometheus';

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
  controllers: [PhotosController],
  providers: [
    PhotosService,
    PrismaService,
    Reflector,
    makeCounterProvider({
      name: 'photo_uploads_total',
      help: 'total number of uploaded photos on the platform',
    }),
  ],
})
export class PhotosModule {}

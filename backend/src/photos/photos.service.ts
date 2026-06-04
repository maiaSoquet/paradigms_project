import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import * as fs from 'node:fs';
import { unlink } from 'node:fs/promises';
import { InjectMetric } from '@willsoto/nestjs-prometheus';
import { Counter } from 'prom-client';

@Injectable()
export class PhotosService {
  constructor(
    private prisma: PrismaService,
    @InjectMetric('photo_uploads_total')
    private readonly uploadCounter: Counter,
  ) {}

  async findAll(search?: string, currentUserId?: number, userRole?: string) {
    const whereCondition: any = {};

    if (search && search.trim() !== '') {
      const cleanSearch = search.trim();
      whereCondition.OR = [
        { hashtags: { has: cleanSearch } },
        { user: { name: { contains: cleanSearch, mode: 'insensitive' } } },
      ];
    }

    return this.prisma.photo.findMany({
      where: whereCondition,
      include: {
        user: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findAllByUser(userId: number) {
    return this.prisma.photo.findMany({
      where: {
        userId: userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async create(
    data: {
      title: string;
      description?: string;
      hashtags: string[];
      url: string;
      userId: number;
    },
    userPackage: string,
  ) {
    //define the limit based on the user's tier
    const MAX_FREE_PHOTOS = 5;
    const limit = userPackage === 'PRO' ? 1000 : MAX_FREE_PHOTOS;

    //fetch all photos uploaded by this user
    const userPhotos = await this.prisma.photo.findMany({
      where: { userId: data.userId },
    });

    //isolate photos created today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const photosToday = userPhotos.filter((photo) => {
      return new Date(photo.createdAt) >= today;
    });

    //quota verification
    if (photosToday.length >= limit) {
      throw new BadRequestException(
        `Quota reached: Your ${userPackage} tier only allows ${limit} uploads per day.`,
      );
    }

    this.uploadCounter.inc();

    return this.prisma.photo.create({
      data: {
        title: data.title,
        description: data.description ?? '',
        hashtags: data.hashtags,
        url: data.url,
        userId: data.userId,
      },
      include: {
        user: {
          select: {
            name: true,
          },
        },
      },
    });
  }

  async updateMetadata(
    id: number,
    userId: number,
    userRole: string,
    updateData: { description?: string; hashtags?: string[] },
  ) {
    const photo = await this.prisma.photo.findUnique({
      where: { id },
    });

    if (!photo) {
      throw new NotFoundException(`Photo with ID ${id} does not exist.`);
    }

    if (userRole !== 'ADMIN' && photo.userId !== userId) {
      throw new ForbiddenException(
        'You are not authorized to modify this photo.',
      );
    }

    return this.prisma.photo.update({
      where: { id },
      data: {
        description: updateData.description,
        hashtags: updateData.hashtags,
      },
    });
  }

  async delete(id: number, userId: number, userRole: string) {
    //check if the photo exists in the database
    const photo = await this.prisma.photo.findUnique({
      where: { id },
    });

    if (!photo) {
      throw new NotFoundException(`Photo with ID ${id} does not exist.`);
    }

    //check permissions (ADMIN can delete anything, USER can only delete their own)
    if (userRole !== 'ADMIN' && photo.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to delete this photo.',
      );
    }

    //physical file deletion from disk storage (LO4)
    try {
      if (fs.existsSync(photo.url)) {
        await unlink(photo.url);
        console.log(`File ${photo.url} successfully deleted.`);
      }
    } catch (err) {
      console.error('File system deletion error:', err);
    }

    //delete record from database
    return this.prisma.photo.delete({
      where: { id },
    });
  }
}

import { Test, TestingModule } from '@nestjs/testing';
import { PhotosService } from './photos.service';
import { PrismaService } from '../prisma.service';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Photo } from '@prisma/client';

describe('PhotosService', () => {
  let service: PhotosService;

  const photoData = {
    title: 'Test Photo',
    url: 'uploads/test.jpg',
    userId: 1,
    hashtags: [] as string[],
  };

  const mockPrisma = {
    photo: {
      findMany: jest.fn<() => Promise<Partial<Photo>[]>>(),
      create: jest.fn<() => Promise<Partial<Photo>>>(),
      findUnique: jest.fn<() => Promise<Partial<Photo> | null>>(),
      delete: jest.fn<() => Promise<Partial<Photo>>>(),
    },
  };

  const mockUploadCounter = {
    inc: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PhotosService,
        { provide: PrismaService, useValue: mockPrisma },
        {
          provide: 'PROM_METRIC_PHOTO_UPLOADS_TOTAL',
          useValue: mockUploadCounter,
        },
      ],
    }).compile();

    service = module.get<PhotosService>(PhotosService);
    jest.clearAllMocks(); // Resets counters and behaviors between tests
  });

  // --- CREATE METHOD TESTS ---

  it('should block upload if FREE tier daily limit is reached', async () => {
    // Arrange: Simulate that the user has already uploaded 5 photos today
    mockPrisma.photo.findMany.mockResolvedValue(
      new Array<Partial<Photo>>(5).fill({ createdAt: new Date() }),
    );

    // Act & Assert: Expecting the service to throw a BadRequestException
    await expect(service.create(photoData, 'FREE')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should allow a PRO account to exceed the 5 photos limit', async () => {
    // Arrange: Simulate 10 photos uploaded today, which is fine for a PRO user
    mockPrisma.photo.findMany.mockResolvedValue(
      new Array<Partial<Photo>>(10).fill({ createdAt: new Date() }),
    );
    mockPrisma.photo.create.mockResolvedValue({ id: 1, title: 'PRO Photo' });

    // Act
    const result = await service.create(photoData, 'PRO');

    // Assert
    expect(result).toBeDefined();
    expect(mockPrisma.photo.create).toHaveBeenCalled();
  });

  // --- DELETE METHOD TESTS ---

  it('should throw NotFoundException if the photo does not exist', async () => {
    // Arrange: Prisma returns null (photo not found in database)
    mockPrisma.photo.findUnique.mockResolvedValue(null);

    // Act & Assert
    await expect(service.delete(1, 1, 'USER')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should prevent a user from deleting someone else photo', async () => {
    // Arrange: Photo belongs to userId 99, but request comes from userId 1
    mockPrisma.photo.findUnique.mockResolvedValue({ id: 1, userId: 99 });

    // Act & Assert
    await expect(service.delete(1, 1, 'USER')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('should allow the owner to delete their own photo', async () => {
    // Arrange: Photo belongs to userId 1, and request comes from userId 1
    mockPrisma.photo.findUnique.mockResolvedValue({
      id: 1,
      userId: 1,
      url: 'uploads/test.jpg',
    });
    mockPrisma.photo.delete.mockResolvedValue({ id: 1 });

    // Act
    const result = await service.delete(1, 1, 'USER');

    // Assert
    expect(result).toBeDefined();
    expect(mockPrisma.photo.delete).toHaveBeenCalled();
  });

  it('should allow an ADMIN to delete a photo belonging to another user', async () => {
    // Arrange: Photo belongs to userId 99, but request comes from an ADMIN (userId 1)
    mockPrisma.photo.findUnique.mockResolvedValue({
      id: 1,
      userId: 99,
      url: 'uploads/test.jpg',
    });
    mockPrisma.photo.delete.mockResolvedValue({ id: 1 });

    // Act
    const result = await service.delete(1, 1, 'ADMIN');

    // Assert
    expect(result).toBeDefined();
    expect(mockPrisma.photo.delete).toHaveBeenCalled();
  });
});

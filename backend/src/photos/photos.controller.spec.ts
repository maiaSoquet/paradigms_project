import { Test, TestingModule } from '@nestjs/testing';
import { PhotosController } from './photos.controller';
import { PhotosService } from './photos.service';
import { PrismaService } from '../prisma.service';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Request } from 'express';

interface MockRequest extends Request {
  user: {
    userId: number;
    email: string;
    role: string;
    package: string;
  };
}

describe('PhotosController', () => {
  let controller: PhotosController;
  let service: PhotosService;

  const mockPhotosService = {
    create: jest.fn(),
    delete: jest.fn(),
    findAllByUser: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PhotosController],
      providers: [
        { provide: PhotosService, useValue: mockPhotosService },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    controller = module.get<PhotosController>(PhotosController);
    service = module.get<PhotosService>(PhotosService);
  });

  it('should call photosService.delete with correctly parsed parameters', async () => {
    const photoId = '10';
    const fakeReq = {
      user: {
        userId: 1,
        email: 'test@test.com',
        role: 'USER',
        package: 'FREE',
      },
    } as unknown as MockRequest;

    // Act: Execution of the controller method
    await controller.remove(photoId, fakeReq);

    // Assert: Verify that the controller forwarded the converted number and data
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const deleteSpy = expect(service.delete);
    deleteSpy.toHaveBeenCalledWith(10, 1, 'USER');
  });
});

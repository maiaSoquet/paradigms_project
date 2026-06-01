import { Test, TestingModule } from '@nestjs/testing';
import { LoggerInterceptor } from './logger.interceptor';
import { PrismaService } from '../../prisma.service';
import { ExecutionContext, CallHandler } from '@nestjs/common';
import { of } from 'rxjs';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

describe('LoggerInterceptor', () => {
  let interceptor: LoggerInterceptor;

  //we create a mock for Prisma to avoid touching the real database
  const mockPrisma = {
    log: {
      create: jest.fn<any>(),
    },
  };

  //we mock the NestJS ExecutionContext to simulate an incoming HTTP Request
  const mockExecutionContext = {
    switchToHttp: jest.fn().mockReturnThis(),
    getRequest: jest.fn().mockReturnValue({
      method: 'POST',
      url: '/auth/login',
      body: { email: 'test@test.com' },
      user: { id: 42, email: 'test@test.com' },
    }),
  } as unknown as ExecutionContext;

  //we mock the CallHandler to simulate the route execution returning data
  const mockCallHandler: CallHandler = {
    handle: jest
      .fn<() => ReturnType<CallHandler['handle']>>()
      .mockReturnValue(of({ access_token: 'fake_token' })),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LoggerInterceptor,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    interceptor = module.get<LoggerInterceptor>(LoggerInterceptor);
    jest.clearAllMocks();
  });

  it('should intercept the request, pass it to the handler, and log the action', (done) => {
    mockPrisma.log.create.mockResolvedValue({ id: 1 });

    // Act: we call the intercept method
    interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
      next: (data) => {
        // Assert 1: we check that the original data goes through untouched
        expect(data).toEqual({ access_token: 'fake_token' });

        // Assert 2: we check that Prisma was called to save the log in the background
        expect(mockPrisma.log.create).toHaveBeenCalledWith({
          data: {
            action: 'POST /auth/login',
            userId: 42,
            details: JSON.stringify({ email: 'test@test.com' }),
          },
        });
        done();
      },
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma.service';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { RegisterDto } from './dto/register.dto';
import { Package } from '@prisma/client';

describe('AuthController', () => {
  let controller: AuthController;
  let service: AuthService;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    service = module.get<AuthService>(AuthService);
  });

  it('should call authService.register with correct data', async () => {
    const dto: RegisterDto = {
      email: 'test@test.com',
      name:'test',
      password: 'password123',
      package: Package.FREE,
    };

    await controller.register(dto);

    // eslint-disable-next-line @typescript-eslint/unbound-method
    const registerSpy = expect(service.register);
    registerSpy.toHaveBeenCalledWith(dto);
  });
});

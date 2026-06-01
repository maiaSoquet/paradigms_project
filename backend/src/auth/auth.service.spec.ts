import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma.service';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { RegisterDto } from './dto/register.dto';
import { Package, Role, User } from '@prisma/client';

jest.mock('bcrypt', () => ({
  hash: jest.fn<
    (data: string | Buffer, saltOrRounds: string | number) => Promise<string>
  >(),
  compare:
    jest.fn<(data: string | Buffer, encrypted: string) => Promise<boolean>>(),
}));

const mockedHash = bcrypt.hash as jest.MockedFunction<
  (data: string | Buffer, saltOrRounds: string | number) => Promise<string>
>;
const mockedCompare = bcrypt.compare as jest.MockedFunction<
  (data: string | Buffer, encrypted: string) => Promise<boolean>
>;

describe('AuthService', () => {
  let service: AuthService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn<any>(),
      create: jest.fn<any>(),
    },
  };

  const mockJwt = {
    signAsync: jest.fn<any>(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  // --- TEST 1 : REGISTER (BCRYPT) ---
  it('should hash password during registration', async () => {
    const registerDto: RegisterDto = {
      email: 'test@test.com',
      name:'test',
      password: 'password123',
      package: Package.FREE,
    };

    mockedHash.mockResolvedValue('hash123');

    const mockCreatedUser: User = {
      id: 1,
      email: registerDto.email,
      name:'test',
      password: 'hash123',
      role: Role.USER,
      package: Package.FREE,
    };

    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockResolvedValue(mockCreatedUser);

    await service.register(registerDto);

    expect(mockedHash).toHaveBeenCalledWith('password123', 10);
    expect(mockPrisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ password: 'hash123' }),
    });
  });

  // --- TEST 2 : LOGIN SUCCESS ---
  it('should return a token if credentials are valid', async () => {
    const loginDto = { email: 'test@test.com', password: 'password123' };
    const mockUser: User = {
      id: 1,
      email: 'test@test.com',
      name:'test',
      password: 'hashed_password_in_db',
      role: Role.USER,
      package: Package.FREE,
    };

    mockPrisma.user.findUnique.mockResolvedValue(mockUser);

    mockedCompare.mockResolvedValue(true);
    mockJwt.signAsync.mockResolvedValue('generated_token');

    const result = await service.login(loginDto);

    expect(result).toEqual({ access_token: 'generated_token' });
  });

  // --- TEST 3 : LOGIN FAILURE ---
  it('should throw an UnauthorizedException if password is incorrect', async () => {
    const loginDto = { email: 'test@test.com', password: 'wrong_password' };
    const mockUser: User = {
      id: 1,
      email: 'test@test.com',
      name:'test',
      password: 'hashed_password_in_db',
      role: Role.USER,
      package: Package.FREE,
    };

    mockPrisma.user.findUnique.mockResolvedValue(mockUser);

    mockedCompare.mockResolvedValue(false);

    await expect(service.login(loginDto)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});

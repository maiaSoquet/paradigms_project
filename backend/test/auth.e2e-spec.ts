import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma.service';
import { describe, it, beforeAll, afterAll, expect } from '@jest/globals';
import { App } from 'supertest/types';

interface RegisterResponse {
  id: number;
  email: string;
}

interface LoginResponse {
  access_token: string;
}

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    prisma = app.get<PrismaService>(PrismaService);

    //remove test user if it remained from a crashed previous run
    await prisma.user.deleteMany({
      where: { email: 'success@test.com' },
    });
  }, 30000);

  //test 1: DTO Validation
  it('/auth/register (POST) -> should reject an invalid email address (400)', () => {
    return request(app.getHttpServer() as App)
      .post('/auth/register')
      .send({
        email: 'bad-email-format',
        password: 'securePassword123',
        name: 'Test User',
        package: 'FREE',
      })
      .expect(400);
  });

  //test 2: Successful Registration
  it('/auth/register (POST) -> should create a user when payload is valid (201)', async () => {
    const validUser = {
      email: 'success@test.com',
      password: 'strongPassword123',
      name: 'John Doe',
      package: 'FREE',
    };

    const response = await request(app.getHttpServer() as App)
      .post('/auth/register')
      .send(validUser)
      .expect(201);

    const body = response.body as RegisterResponse;
    expect(body).toHaveProperty('id');
    expect(body.email).toBe(validUser.email);
  });

  //test 3: Successful Login
  it('/auth/login (POST) -> should authenticate user and return a JWT token (201)', async () => {
    const response = await request(app.getHttpServer() as App)
      .post('/auth/login')
      .send({ email: 'success@test.com', password: 'strongPassword123' })
      .expect(201);

    const body = response.body as LoginResponse;
    expect(body).toHaveProperty('access_token');
  });

  afterAll(async () => {
    //cleanup
    await prisma.user.deleteMany({
      where: { email: 'success@test.com' },
    });
    await app.close();
  });
});

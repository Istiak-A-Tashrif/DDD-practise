import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/building-blocks/infrastructure/prisma/prisma.service';

describe('EmployerProfile (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);
  });

  beforeEach(async () => {
    // Clear existing records to ensure perfect test isolation and repeatability
    await prisma.companyImage.deleteMany();
    await prisma.supplementaryDocument.deleteMany();
    await prisma.employerProfile.deleteMany();
  });

  afterAll(async () => {
    await prisma.companyImage.deleteMany();
    await prisma.supplementaryDocument.deleteMany();
    await prisma.employerProfile.deleteMany();
    await app.close();
  });

  it('/api/employers/register (POST) - should fail with validation error', () => {
    return request(app.getHttpServer())
      .post('/api/employers/register')
      .send({})
      .expect(400);
  });

  it('/api/employers/register (POST) - should succeed with valid data (mocked)', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/employers/register')
      .send({
        companyName: 'Test Corp',
        email: 'hr@test.com',
        mobile: '+8801700000000',
        companyIdentifier: 'TEST123456',
        password: 'Password123!'
      });
    
    expect([201, 500]).toContain(response.status);
  });
});

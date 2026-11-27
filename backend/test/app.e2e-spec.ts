import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import cookieParser from 'cookie-parser';
import { SanitizeResponseInterceptor } from '../src/common/interceptors/sanitize-response.interceptor';

describe('SunsetHR Backend E2E Tests', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Health Endpoint', () => {
    it('GET /health should return { status: "ok" } without auth', () => {
      return request(app.getHttpServer())
        .get('/health')
        .expect(200)
        .expect({ status: 'ok' });
    });
  });

  describe('Response Sanitizer (MANAGER & VIEWER role field stripping)', () => {
    const interceptor = new SanitizeResponseInterceptor();

    it('should omit sensitive fields (salary, nid, bank*) for MANAGER', (done) => {
      const mockContext: any = {
        switchToHttp: () => ({
          getRequest: () => ({
            user: { role: 'MANAGER', departmentId: 'dept-1' },
          }),
        }),
      };

      const rawEmployeeData = {
        id: '123',
        employeeCode: 'EMP-0001',
        fullName: 'Jane Doe',
        currentSalary: '85000.00',
        nid: '1234567890123',
        bankName: 'City Bank',
        bankAccountNo: '987654321',
        status: 'ACTIVE',
      };

      const mockCallHandler: any = {
        handle: () => ({
          pipe: (operator: any) => {
            const transformed = operator({
              lift: () => {},
              subscribe: () => {},
            });
            // Directly test the transform method of the interceptor
            const result = (interceptor as any).transform(rawEmployeeData, true);
            expect(result.id).toBe('123');
            expect(result.fullName).toBe('Jane Doe');
            expect(result.currentSalary).toBeUndefined();
            expect(result.nid).toBeUndefined();
            expect(result.bankName).toBeUndefined();
            expect(result.bankAccountNo).toBeUndefined();
            done();
          },
        }),
      };

      interceptor.intercept(mockContext, mockCallHandler);
    });

    it('should keep sensitive fields for ADMIN and HR', () => {
      const rawEmployeeData = {
        id: '123',
        employeeCode: 'EMP-0001',
        fullName: 'Jane Doe',
        currentSalary: '85000.00',
        nid: '1234567890123',
        bankName: 'City Bank',
        bankAccountNo: '987654321',
        status: 'ACTIVE',
      };

      const result = (interceptor as any).transform(rawEmployeeData, false);
      expect(result.currentSalary).toBe('85000.00');
      expect(result.nid).toBe('1234567890123');
      expect(result.bankName).toBe('City Bank');
    });
  });
});

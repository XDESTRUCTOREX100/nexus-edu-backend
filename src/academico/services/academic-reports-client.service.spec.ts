import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AcademicReportsClientService } from './academic-reports-client.service';
import { Matricula, EstadoMatricula } from '../entities/matricula.entity';
import { EstadoInscripcion, Inscripcion } from '../entities/inscripcion.entity';

describe('AcademicReportsClientService', () => {
  let service: AcademicReportsClientService;
  let matriculaRepository: jest.Mocked<Partial<Repository<Matricula>>>;

  const mockInscripcion: Inscripcion = {
    id: 10,
    matriculaId: 1,
    cursoId: 201,
    docenteId: 301,
    grupo: 'A',
    estado: EstadoInscripcion.ACTIVA,
    createdAt: new Date(),
    updatedAt: new Date(),
    matricula: null as unknown as Matricula,
    calificaciones: [],
    asistencias: [],
  };

  const mockMatricula: Matricula = {
    id: 1,
    estudianteId: 100,
    periodoAcademico: '2026-1',
    fechaMatricula: new Date('2026-02-01'),
    estado: EstadoMatricula.ACTIVA,
    createdAt: new Date(),
    updatedAt: new Date(),
    inscripciones: [mockInscripcion],
  };

  beforeEach(async () => {
    matriculaRepository = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AcademicReportsClientService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'REPORTS_SERVICE_URL') {
                return 'http://localhost:3001';
              }
              return null;
            }),
          },
        },
        {
          provide: getRepositoryToken(Matricula),
          useValue: matriculaRepository,
        },
      ],
    }).compile();

    service = module.get<AcademicReportsClientService>(
      AcademicReportsClientService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('checkHealth', () => {
    it('debe retornar la salud del microservicio cuando responde OK', async () => {
      const mockHealth = {
        status: 'ok',
        service: 'academic-reports-service',
        version: '1.0.0',
        port: 3001,
        uptimeSeconds: 120,
        timestamp: new Date().toISOString(),
      };

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockHealth),
      });

      const result = await service.checkHealth();

      expect(result.status).toBe('ok');
      expect(result.service).toBe('academic-reports-service');
      expect(result.microserviceUrl).toBe('http://localhost:3001');
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3001/health',
        expect.anything(),
      );
    });

    it('debe lanzar ServiceUnavailableException cuando el microservicio está caído', async () => {
      global.fetch = jest
        .fn()
        .mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3001'));

      await expect(service.checkHealth()).rejects.toThrow(
        ServiceUnavailableException,
      );
    });
  });

  describe('generarCertificadoMatriculaPdf', () => {
    it('debe lanzar NotFoundException si la matrícula no existe', async () => {
      (matriculaRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.generarCertificadoMatriculaPdf(999)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('debe retornar un Buffer con el PDF generado por el microservicio', async () => {
      (matriculaRepository.findOne as jest.Mock).mockResolvedValue(
        mockMatricula,
      );

      const mockPdfBytes = Buffer.from('%PDF-1.4 Mock PDF content');

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(mockPdfBytes.buffer),
      });

      const buffer = await service.generarCertificadoMatriculaPdf(1);

      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.toString()).toContain('%PDF');
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/documents/matricula-certificate',
        expect.objectContaining({
          method: 'POST',
        }),
      );
    });

    it('debe lanzar ServiceUnavailableException si el microservicio retorna error HTTP', async () => {
      (matriculaRepository.findOne as jest.Mock).mockResolvedValue(
        mockMatricula,
      );

      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: () => Promise.resolve('Internal Error in PDF generation'),
      });

      await expect(service.generarCertificadoMatriculaPdf(1)).rejects.toThrow(
        ServiceUnavailableException,
      );
    });
  });

  describe('generarCertificadoMatriculaBase64', () => {
    it('debe retornar el certificado en formato base64 con metadatos', async () => {
      (matriculaRepository.findOne as jest.Mock).mockResolvedValue(
        mockMatricula,
      );

      const mockResponse = {
        success: true,
        documentType: 'CERTIFICADO_MATRICULA',
        matriculaId: 1,
        fileName: 'certificado-matricula-1.pdf',
        contentType: 'application/pdf',
        sizeBytes: 1024,
        base64: 'JVBERi0xLjQKJcTl8uXr...',
      };

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await service.generarCertificadoMatriculaBase64(1);

      expect(result.success).toBe(true);
      expect(result.base64).toBe(mockResponse.base64);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/documents/matricula-certificate?format=base64',
        expect.objectContaining({
          method: 'POST',
        }),
      );
    });
  });
});

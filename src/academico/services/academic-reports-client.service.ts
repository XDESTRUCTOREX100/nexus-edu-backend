import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Matricula } from '../entities/matricula.entity';

export interface ReporteMatriculaBase64Response {
  success: boolean;
  documentType: string;
  matriculaId: number;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  base64: string;
}

export interface MicroserviceHealthResponse {
  status: string;
  service: string;
  version: string;
  port: number | string;
  uptimeSeconds: number;
  timestamp: string;
  microserviceUrl: string;
}

@Injectable()
export class AcademicReportsClientService {
  private readonly logger = new Logger(AcademicReportsClientService.name);
  private readonly baseUrl: string;
  private readonly timeoutMs = 7000;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Matricula)
    private readonly matriculaRepository: Repository<Matricula>,
  ) {
    this.baseUrl = (
      this.configService.get<string>('REPORTS_SERVICE_URL') ||
      'http://localhost:3001'
    ).replace(/\/$/, '');
  }

  /**
   * Consulta el estado de salud del microservicio desacoplado.
   */
  async checkHealth(): Promise<MicroserviceHealthResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);

    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Respuesta no satisfactoria: HTTP ${response.status}`);
      }

      const data = (await response.json()) as Omit<
        MicroserviceHealthResponse,
        'microserviceUrl'
      >;
      return {
        ...data,
        microserviceUrl: this.baseUrl,
      };
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Fallo al conectar con el microservicio de reportes en ${this.baseUrl}: ${msg}`,
      );
      throw new ServiceUnavailableException(
        `El microservicio de reportes académicos en ${this.baseUrl} no está disponible. ` +
          `Asegúrese de haberlo iniciado (ej: npm run start:reports-service). Error: ${msg}`,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Solicita al microservicio la generación del Certificado Oficial de Matrícula en PDF (Buffer).
   */
  async generarCertificadoMatriculaPdf(matriculaId: number): Promise<Buffer> {
    const payload = await this.obtenerPayloadMatricula(matriculaId);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(
        `${this.baseUrl}/api/documents/matricula-certificate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Microservicio retornó status ${response.status}: ${errorText}`,
        );
      }

      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Error comunicándose con el microservicio para generar certificado de matrícula #${matriculaId}: ${msg}`,
      );
      throw new ServiceUnavailableException(
        `Error de comunicación con el microservicio de reportes académicos: ${msg}`,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Solicita al microservicio el certificado en formato JSON con Base64.
   */
  async generarCertificadoMatriculaBase64(
    matriculaId: number,
  ): Promise<ReporteMatriculaBase64Response> {
    const payload = await this.obtenerPayloadMatricula(matriculaId);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(
        `${this.baseUrl}/api/documents/matricula-certificate?format=base64`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Microservicio retornó status ${response.status}: ${errorText}`,
        );
      }

      return (await response.json()) as ReporteMatriculaBase64Response;
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Error comunicándose con el microservicio (base64) para matrícula #${matriculaId}: ${msg}`,
      );
      throw new ServiceUnavailableException(
        `Error de comunicación con el microservicio de reportes: ${msg}`,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Obtiene la matrícula con sus inscripciones desde la base de datos central.
   */
  private async obtenerPayloadMatricula(matriculaId: number) {
    const matricula = await this.matriculaRepository.findOne({
      where: { id: matriculaId },
      relations: {
        inscripciones: true,
      },
    });

    if (!matricula) {
      throw new NotFoundException(
        `Matrícula con ID ${matriculaId} no encontrada.`,
      );
    }

    return {
      matriculaId: matricula.id,
      estudianteId: matricula.estudianteId,
      periodoAcademico: matricula.periodoAcademico,
      fechaMatricula: matricula.fechaMatricula,
      estado: matricula.estado,
      inscripciones: (matricula.inscripciones || []).map((i) => ({
        id: i.id,
        cursoId: i.cursoId,
        docenteId: i.docenteId,
        grupo: i.grupo,
        estado: i.estado,
      })),
    };
  }
}

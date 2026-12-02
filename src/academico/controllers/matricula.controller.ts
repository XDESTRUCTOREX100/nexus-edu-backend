import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../../seguridad/common/jwt-auth.guard';
import { Roles } from '../../seguridad/common/roles.decorator';
import { RolesGuard } from '../../seguridad/common/roles.guard';
import { MatriculaService } from '../services/matricula.service';
import { AcademicReportsClientService } from '../services/academic-reports-client.service';
import { CreateMatriculaDto } from '../dto/matricula/create-matricula.dto';
import { UpdateMatriculaDto } from '../dto/matricula/update-matricula.dto';

@Controller('academico/matriculas')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MatriculaController {
  constructor(
    private readonly matriculaService: MatriculaService,
    private readonly academicReportsClientService: AcademicReportsClientService,
  ) {}

  @Post()
  @Roles('ADMIN', 'COORDINADOR', 'administrador')
  create(@Body() createMatriculaDto: CreateMatriculaDto) {
    return this.matriculaService.create(createMatriculaDto);
  }

  @Get()
  @Roles('ADMIN', 'DOCENTE', 'ESTUDIANTE', 'administrador')
  findAll() {
    return this.matriculaService.findAll();
  }

  /**
   * Endpoint de monitoreo para comprobar la conexión y salud del microservicio de reportes.
   */
  @Get('reportes/health')
  checkReportesHealth() {
    return this.academicReportsClientService.checkHealth();
  }

  @Get(':id')
  @Roles('ADMIN', 'DOCENTE', 'ESTUDIANTE', 'administrador')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.matriculaService.findOne(id);
  }

  @Get(':id/inscripciones')
  @Roles('ADMIN', 'DOCENTE', 'ESTUDIANTE', 'administrador')
  findInscripciones(@Param('id', ParseIntPipe) id: number) {
    return this.matriculaService.findInscripciones(id);
  }

  /**
   * Genera y descarga el Certificado Oficial de Matrícula en PDF consumiendo el microservicio.
   */
  @Get(':id/certificado-pdf')
  async descargarCertificadoPdf(
    @Param('id', ParseIntPipe) id: number,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const buffer =
      await this.academicReportsClientService.generarCertificadoMatriculaPdf(
        id,
      );

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="certificado-matricula-${id}.pdf"`,
      'Content-Length': buffer.length.toString(),
    });

    return new StreamableFile(buffer);
  }

  /**
   * Obtiene el certificado de matrícula en formato JSON codificado en Base64.
   */
  @Get(':id/certificado-base64')
  obtenerCertificadoBase64(@Param('id', ParseIntPipe) id: number) {
    return this.academicReportsClientService.generarCertificadoMatriculaBase64(
      id,
    );
  }

  @Patch(':id')
  @Roles('ADMIN', 'COORDINADOR', 'administrador')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateMatriculaDto: UpdateMatriculaDto,
  ) {
    return this.matriculaService.update(id, updateMatriculaDto);
  }

  @Delete(':id')
  @Roles('ADMIN', 'COORDINADOR', 'administrador')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.matriculaService.remove(id);
  }
}

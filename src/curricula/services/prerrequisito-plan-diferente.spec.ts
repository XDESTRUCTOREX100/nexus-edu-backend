import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
import { PrerrequisitoService } from './prerrequisito.service';
import { AsignaturaService } from './asignatura.service';
import { Prerrequisito } from '../entities/prerrequisito.entity';

describe('PrerrequisitosService - Validación de Planes (Unitario)', () => {
  let service: PrerrequisitoService;
  let prerrequisitoRepoMock: { findOne: jest.Mock; create: jest.Mock; save: jest.Mock };
  let asignaturaServiceMock: { validarPrerrequisito: jest.Mock };

  beforeEach(async () => {
    asignaturaServiceMock = {
      validarPrerrequisito: jest.fn(),
    };
    prerrequisitoRepoMock = {
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PrerrequisitoService,
        { provide: AsignaturaService, useValue: asignaturaServiceMock },
        { provide: getRepositoryToken(Prerrequisito), useValue: prerrequisitoRepoMock },
      ],
    }).compile();

    service = module.get<PrerrequisitoService>(PrerrequisitoService);
  });

  it('Debe lanzar BadRequestException si el prerrequisito pertenece a un plan de estudio diferente', async () => {
    const dto = { asignaturaId: 10, asignaturaPrerrequisitoId: 20 };
    asignaturaServiceMock.validarPrerrequisito.mockRejectedValue(
      new BadRequestException('La asignatura prerrequisito debe pertenecer al mismo plan de estudio que la asignatura destino.'),
    );

    await expect(service.create(dto)).rejects.toThrow(BadRequestException);
    expect(prerrequisitoRepoMock.save).not.toHaveBeenCalled();
  });
});

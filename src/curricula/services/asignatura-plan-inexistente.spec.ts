import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
import { AsignaturaService } from './asignatura.service';
import { Asignatura } from '../entities/asignatura.entity';
import { PlanEstudio } from '../entities/plan-estudio.entity';

describe('AsignaturasService - Plan Inexistente (Unitario)', () => {
  let service: AsignaturaService;
  let asignaturaRepoMock: { save: jest.Mock };
  let planEstudioRepoMock: { findOne: jest.Mock };

  beforeEach(async () => {
    asignaturaRepoMock = {
      save: jest.fn(),
    };
    planEstudioRepoMock = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AsignaturaService,
        { provide: getRepositoryToken(Asignatura), useValue: asignaturaRepoMock },
        { provide: getRepositoryToken(PlanEstudio), useValue: planEstudioRepoMock },
      ],
    }).compile();

    service = module.get<AsignaturaService>(AsignaturaService);
  });

  it('Debe lanzar BadRequestException si el planEstudioId no existe', async () => {
    const dto = { codigo: 'ASIG-999', nombre: 'Materia Huérfana', creditos: 3, planEstudioId: 99 };

    planEstudioRepoMock.findOne.mockResolvedValue(null);

    await expect(service.create(dto)).rejects.toThrow(BadRequestException);
    expect(asignaturaRepoMock.save).not.toHaveBeenCalled();
  });
});

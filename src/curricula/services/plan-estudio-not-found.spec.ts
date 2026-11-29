import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { PlanEstudioService } from './plan-estudio.service';
import { PlanEstudio } from '../entities/plan-estudio.entity';

describe('PlanesEstudioService - Buscar por ID Inexistente (Unitario)', () => {
  let service: PlanEstudioService;
  let planEstudioRepoMock: { findOne: jest.Mock };

  beforeEach(async () => {
    planEstudioRepoMock = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlanEstudioService,
        { provide: getRepositoryToken(PlanEstudio), useValue: planEstudioRepoMock },
      ],
    }).compile();

    service = module.get<PlanEstudioService>(PlanEstudioService);
  });

  it('Debe lanzar NotFoundException si no encuentra el plan de estudio por ID', async () => {
    planEstudioRepoMock.findOne.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });
});

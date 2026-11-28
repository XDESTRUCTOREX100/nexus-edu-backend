import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AsignaturaService } from './asignatura.service';
import { Asignatura } from '../entities/asignatura.entity';
import { PlanEstudio } from '../entities/plan-estudio.entity';

describe('AsignaturasService - Creación Exitosa (Unitario)', () => {
  let service: AsignaturaService;
  let asignaturaRepoMock: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
  };
  let planEstudioRepoMock: {
    findOne: jest.Mock;
  };

  beforeEach(async () => {
    asignaturaRepoMock = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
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

  it('Debe crear y retornar una nueva asignatura si el plan de estudio existe', async () => {
    const dto = { codigo: 'ASIG-101', nombre: 'Proyecto 2', creditos: 4, planEstudioId: 1 };
    const planFake = { id: 1, nombre: 'Ingeniería de Sistemas' };
    const asignaturaFake = { id: 1, ...dto, planEstudio: planFake };

    planEstudioRepoMock.findOne.mockResolvedValue(planFake);
    asignaturaRepoMock.findOne.mockResolvedValue(null);
    asignaturaRepoMock.create.mockReturnValue(asignaturaFake);
    asignaturaRepoMock.save.mockResolvedValue(asignaturaFake);

    const resultado = await service.create(dto);

    expect(planEstudioRepoMock.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
    expect(asignaturaRepoMock.save).toHaveBeenCalledWith(asignaturaFake);
    expect(resultado).toEqual(asignaturaFake);
  });
});

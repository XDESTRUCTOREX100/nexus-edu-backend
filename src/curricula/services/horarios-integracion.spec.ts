import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
import { HorarioService } from './horario.service';
import { Horario } from '../entities/horario.entity';
import { Asignatura } from '../entities/asignatura.entity';
import { EspacioFisico } from '../entities/espacio-fisico.entity';
import { DiaSemana } from '../enums/academico.enums';

describe('Modulo Curricular - Prueba de Integración (HorarioService)', () => {
  let service: HorarioService;
  let horarioRepoMock: {
    find: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };
  let asignaturaRepoMock: { findOne: jest.Mock };
  let espacioFisicoRepoMock: { findOne: jest.Mock };
  let moduleRef: TestingModule;

  beforeAll(async () => {
    horarioRepoMock = {
      find: jest.fn().mockResolvedValue([]),
      create: jest.fn((dto: Partial<Horario>): Partial<Horario> => dto),
      save: jest.fn((horario: Partial<Horario>) =>
        Promise.resolve({ id: 1, ...horario }),
      ),
    };
    asignaturaRepoMock = {
      findOne: jest.fn().mockResolvedValue({ id: 1 }),
    };
    espacioFisicoRepoMock = {
      findOne: jest.fn().mockResolvedValue({ id: 5 }),
    };

    moduleRef = await Test.createTestingModule({
      providers: [
        HorarioService,
        { provide: getRepositoryToken(Horario), useValue: horarioRepoMock },
        { provide: getRepositoryToken(Asignatura), useValue: asignaturaRepoMock },
        {
          provide: getRepositoryToken(EspacioFisico),
          useValue: espacioFisicoRepoMock,
        },
      ],
    }).compile();

    service = moduleRef.get<HorarioService>(HorarioService);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  beforeEach(() => {
    horarioRepoMock.find.mockResolvedValue([]);
  });

  it('1. Debe guardar exitosamente un horario si no hay traslapes', async () => {
    const dto = {
      asignaturaId: 1,
      espacioFisicoId: 5,
      periodoId: 1,
      diaSemana: DiaSemana.LUNES,
      horaInicio: '08:00',
      horaFin: '10:00',
    };

    const resultado = await service.create(dto);

    expect(horarioRepoMock.save).toHaveBeenCalled();
    expect(resultado.diaSemana).toBe(DiaSemana.LUNES);
  });

  it('2. Debe lanzar BadRequestException al detectar cruce de horario', async () => {
    horarioRepoMock.find.mockResolvedValue([
      {
        id: 100,
        asignaturaId: 1,
        espacioFisicoId: 5,
        diaSemana: DiaSemana.LUNES,
        horaInicio: '08:00',
        horaFin: '10:00',
      },
    ]);

    const dtoNuevo = {
      asignaturaId: 2,
      espacioFisicoId: 5,
      periodoId: 1,
      diaSemana: DiaSemana.LUNES,
      horaInicio: '09:00',
      horaFin: '11:00',
    };

    await expect(service.create(dtoNuevo)).rejects.toThrow(BadRequestException);
  });
});

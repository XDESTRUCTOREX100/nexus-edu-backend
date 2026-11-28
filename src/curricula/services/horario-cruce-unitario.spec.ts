import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
import { HorarioService } from './horario.service';
import { Horario } from '../entities/horario.entity';
import { Asignatura } from '../entities/asignatura.entity';
import { EspacioFisico } from '../entities/espacio-fisico.entity';
import { DiaSemana } from '../enums/academico.enums';

describe('HorariosService - Solapamiento en Aula (Unitario)', () => {
  let service: HorarioService;
  let horarioRepoMock: { find: jest.Mock; create: jest.Mock; save: jest.Mock };
  let asignaturaRepoMock: { findOne: jest.Mock };
  let espacioFisicoRepoMock: { findOne: jest.Mock };

  beforeEach(async () => {
    horarioRepoMock = {
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };
    asignaturaRepoMock = { findOne: jest.fn().mockResolvedValue({ id: 1 }) };
    espacioFisicoRepoMock = { findOne: jest.fn().mockResolvedValue({ id: 5 }) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HorarioService,
        { provide: getRepositoryToken(Horario), useValue: horarioRepoMock },
        { provide: getRepositoryToken(Asignatura), useValue: asignaturaRepoMock },
        { provide: getRepositoryToken(EspacioFisico), useValue: espacioFisicoRepoMock },
      ],
    }).compile();

    service = module.get<HorarioService>(HorarioService);
  });

  it('Debe lanzar ConflictException si existe solapamiento de horario en la misma aula', async () => {
    const dto = {
      asignaturaId: 1,
      espacioFisicoId: 5,
      periodoId: 1,
      diaSemana: DiaSemana.LUNES,
      horaInicio: '08:00',
      horaFin: '10:00',
    };

    const horarioExistente = [{
      id: 100,
      asignaturaId: 1,
      espacioFisicoId: 5,
      diaSemana: DiaSemana.LUNES,
      horaInicio: '08:00',
      horaFin: '10:00',
    }];
    horarioRepoMock.find.mockResolvedValue(horarioExistente);

    await expect(service.create(dto)).rejects.toThrow(BadRequestException);
    expect(horarioRepoMock.save).not.toHaveBeenCalled();
  });
});

import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundDomainException,
  BadRequestDomainException,
} from '../../../shared/exceptions/domain.exception';
import { DisciplineServiceInterface } from '../contracts/discipline-service.interface';
import { CreateDisciplineDto } from '../dto/create-discipline.dto';
import { DisciplineResponseDto } from '../dto/discipline-response.dto';
import { UpdateDisciplineDto } from '../dto/update-discipline.dto';
import { Discipline } from '../entities/discipline.entity';
import { DisciplineStatus } from '../enums/discipline-status.enum';
import {
  DISCIPLINE_REPOSITORY,
  type DisciplineRepositoryInterface,
} from '../repositories/discipline-repository.interface';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

@Injectable()
export class DisciplineService implements DisciplineServiceInterface {
  constructor(
    @Inject(DISCIPLINE_REPOSITORY)
    private readonly disciplineRepository: DisciplineRepositoryInterface,
  ) {}

  async create(dto: CreateDisciplineDto): Promise<DisciplineResponseDto> {
    await this.ensureNameIsFree(dto.name);

    const discipline = new Discipline();
    discipline.name = dto.name;
    discipline.status = DisciplineStatus.Active;
    discipline.ranks = dto.ranks ?? [];

    const saved = await this.disciplineRepository.save(discipline);
    return DisciplineResponseDto.fromEntity(saved);
  }

  async findByUuid(uuid: string): Promise<DisciplineResponseDto> {
    const discipline = await this.getOrFail(uuid);
    return DisciplineResponseDto.fromEntity(discipline);
  }

  async findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<DisciplineResponseDto>> {
    const [disciplines, total] = await this.disciplineRepository.findPaginated(
      page,
      limit,
    );
    const data = disciplines.map((d) => DisciplineResponseDto.fromEntity(d));
    return PaginatedResponseDto.from(data, total, page, limit);
  }

  async update(
    uuid: string,
    dto: UpdateDisciplineDto,
  ): Promise<DisciplineResponseDto> {
    const discipline = await this.getOrFail(uuid);

    if (dto.name && dto.name !== discipline.name) {
      await this.ensureNameIsFree(dto.name);
      discipline.name = dto.name;
    }
    if (dto.ranks !== undefined) discipline.ranks = dto.ranks;

    const saved = await this.disciplineRepository.save(discipline);
    return DisciplineResponseDto.fromEntity(saved);
  }

  async delete(uuid: string): Promise<void> {
    const discipline = await this.getOrFail(uuid);
    await this.disciplineRepository.softRemove(discipline);
  }

  activate(uuid: string): Promise<DisciplineResponseDto> {
    return this.changeStatus(uuid, DisciplineStatus.Active);
  }

  deactivate(uuid: string): Promise<DisciplineResponseDto> {
    return this.changeStatus(uuid, DisciplineStatus.Inactive);
  }

  private async changeStatus(
    uuid: string,
    status: DisciplineStatus,
  ): Promise<DisciplineResponseDto> {
    const discipline = await this.getOrFail(uuid);
    if (discipline.status === status) {
      return DisciplineResponseDto.fromEntity(discipline);
    }
    discipline.status = status;
    const saved = await this.disciplineRepository.save(discipline);
    return DisciplineResponseDto.fromEntity(saved);
  }

  private async getOrFail(uuid: string): Promise<Discipline> {
    const discipline = await this.disciplineRepository.findByUuid(uuid);
    if (!discipline) {
      throw new NotFoundDomainException(
        `Discipline with uuid ${uuid} not found`,
      );
    }
    return discipline;
  }

  private async ensureNameIsFree(name: string): Promise<void> {
    const existing = await this.disciplineRepository.findByName(name);
    if (existing) {
      throw new BadRequestDomainException('Discipline name is already in use');
    }
  }
}

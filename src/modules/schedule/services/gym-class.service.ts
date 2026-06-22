import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundDomainException,
  BadRequestDomainException,
} from '../../../shared/exceptions/domain.exception';
import { GymClassServiceInterface } from '../contracts/gym-class-service.interface';
import { CreateGymClassDto } from '../dto/create-gym-class.dto';
import { GymClassQueryDto } from '../dto/gym-class-query.dto';
import { GymClassResponseDto } from '../dto/gym-class-response.dto';
import { UpdateGymClassDto } from '../dto/update-gym-class.dto';
import { GymClass } from '../entities/gym-class.entity';
import { GymClassStatus } from '../enums/gym-class-status.enum';
import {
  GYM_CLASS_REPOSITORY,
  type DisciplineSnapshot,
  type GymClassRepositoryInterface,
  type InstructorSnapshot,
} from '../repositories/gym-class-repository.interface';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

const ACTIVE_STATUS = 'active';

@Injectable()
export class GymClassService implements GymClassServiceInterface {
  constructor(
    @Inject(GYM_CLASS_REPOSITORY)
    private readonly gymClassRepository: GymClassRepositoryInterface,
  ) {}

  async create(dto: CreateGymClassDto): Promise<GymClassResponseDto> {
    await this.ensureNameIsFree(dto.name);
    const discipline = await this.getActiveDisciplineOrFail(dto.disciplineUuid);
    const instructor = await this.getEligibleInstructorOrFail(
      dto.instructorUuid,
      dto.disciplineUuid,
    );

    const gymClass = new GymClass();
    gymClass.name = dto.name;
    gymClass.disciplineUuid = dto.disciplineUuid;
    gymClass.disciplineNameSnapshot = discipline.name;
    gymClass.description = dto.description ?? null;
    gymClass.instructorUuid = dto.instructorUuid;
    gymClass.instructorNameSnapshot = instructor.name;
    gymClass.capacity = dto.capacity;
    gymClass.durationMinutes = dto.durationMinutes;
    gymClass.status = GymClassStatus.Active;

    const saved = await this.gymClassRepository.save(gymClass);
    return GymClassResponseDto.fromEntity(saved);
  }

  async findByUuid(uuid: string): Promise<GymClassResponseDto> {
    const gymClass = await this.getOrFail(uuid);
    return GymClassResponseDto.fromEntity(gymClass);
  }

  async findAll(
    query: GymClassQueryDto,
  ): Promise<PaginatedResponseDto<GymClassResponseDto>> {
    const [classes, total] = await this.gymClassRepository.findPaginated(
      query.page,
      query.limit,
      query.disciplineUuid,
    );
    const data = classes.map((c) => GymClassResponseDto.fromEntity(c));
    return PaginatedResponseDto.from(data, total, query.page, query.limit);
  }

  async update(
    uuid: string,
    dto: UpdateGymClassDto,
  ): Promise<GymClassResponseDto> {
    const gymClass = await this.getOrFail(uuid);

    if (dto.name && dto.name !== gymClass.name) {
      await this.ensureNameIsFree(dto.name);
      gymClass.name = dto.name;
    }
    if (dto.description !== undefined) gymClass.description = dto.description;
    if (dto.capacity !== undefined) gymClass.capacity = dto.capacity;
    if (dto.durationMinutes !== undefined) {
      gymClass.durationMinutes = dto.durationMinutes;
    }

    const disciplineChanged =
      dto.disciplineUuid !== undefined &&
      dto.disciplineUuid !== gymClass.disciplineUuid;
    const instructorChanged =
      dto.instructorUuid !== undefined &&
      dto.instructorUuid !== gymClass.instructorUuid;

    if (disciplineChanged || instructorChanged) {
      const disciplineUuid = dto.disciplineUuid ?? gymClass.disciplineUuid;
      const instructorUuid = dto.instructorUuid ?? gymClass.instructorUuid;
      const discipline = await this.getActiveDisciplineOrFail(disciplineUuid);
      const instructor = await this.getEligibleInstructorOrFail(
        instructorUuid,
        disciplineUuid,
      );
      gymClass.disciplineUuid = disciplineUuid;
      gymClass.disciplineNameSnapshot = discipline.name;
      gymClass.instructorUuid = instructorUuid;
      gymClass.instructorNameSnapshot = instructor.name;
    }

    const saved = await this.gymClassRepository.save(gymClass);
    return GymClassResponseDto.fromEntity(saved);
  }

  async delete(uuid: string): Promise<void> {
    const gymClass = await this.getOrFail(uuid);
    await this.gymClassRepository.softRemove(gymClass);
  }

  activate(uuid: string): Promise<GymClassResponseDto> {
    return this.changeStatus(uuid, GymClassStatus.Active);
  }

  deactivate(uuid: string): Promise<GymClassResponseDto> {
    return this.changeStatus(uuid, GymClassStatus.Inactive);
  }

  private async changeStatus(
    uuid: string,
    status: GymClassStatus,
  ): Promise<GymClassResponseDto> {
    const gymClass = await this.getOrFail(uuid);
    if (gymClass.status === status) {
      return GymClassResponseDto.fromEntity(gymClass);
    }
    gymClass.status = status;
    const saved = await this.gymClassRepository.save(gymClass);
    return GymClassResponseDto.fromEntity(saved);
  }

  private async getOrFail(uuid: string): Promise<GymClass> {
    const gymClass = await this.gymClassRepository.findByUuid(uuid);
    if (!gymClass) {
      throw new NotFoundDomainException(
        `Gym class with uuid ${uuid} not found`,
      );
    }
    return gymClass;
  }

  private async ensureNameIsFree(name: string): Promise<void> {
    const existing = await this.gymClassRepository.findByName(name);
    if (existing) {
      throw new BadRequestDomainException('Gym class name is already in use');
    }
  }

  private async getActiveDisciplineOrFail(
    uuid: string,
  ): Promise<DisciplineSnapshot> {
    const discipline = await this.gymClassRepository.findDiscipline(uuid);
    if (!discipline) {
      throw new NotFoundDomainException(
        `Discipline with uuid ${uuid} not found`,
      );
    }
    if (discipline.status !== ACTIVE_STATUS) {
      throw new BadRequestDomainException('Discipline is not active');
    }
    return discipline;
  }

  private async getEligibleInstructorOrFail(
    instructorUuid: string,
    disciplineUuid: string,
  ): Promise<InstructorSnapshot> {
    const instructor =
      await this.gymClassRepository.findInstructor(instructorUuid);
    if (!instructor) {
      throw new NotFoundDomainException(
        `Instructor with uuid ${instructorUuid} not found`,
      );
    }
    if (instructor.status !== ACTIVE_STATUS) {
      throw new BadRequestDomainException('Instructor is not active');
    }
    if (!instructor.specialtyUuids.includes(disciplineUuid)) {
      throw new BadRequestDomainException(
        'Instructor does not teach this discipline',
      );
    }
    return instructor;
  }
}

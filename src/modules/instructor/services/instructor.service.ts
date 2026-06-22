import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundDomainException,
  BadRequestDomainException,
} from '../../../shared/exceptions/domain.exception';
import { InstructorServiceInterface } from '../contracts/instructor-service.interface';
import { CreateInstructorDto } from '../dto/create-instructor.dto';
import { InstructorResponseDto } from '../dto/instructor-response.dto';
import { UpdateInstructorDto } from '../dto/update-instructor.dto';
import { Instructor } from '../entities/instructor.entity';
import { InstructorStatus } from '../enums/instructor-status.enum';
import {
  INSTRUCTOR_REPOSITORY,
  type InstructorRepositoryInterface,
} from '../repositories/instructor-repository.interface';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import {
  FILE_UPLOAD_SERVICE,
  type FileUploadServiceInterface,
} from '../../file-upload/contracts/file-upload-service.interface';

@Injectable()
export class InstructorService implements InstructorServiceInterface {
  constructor(
    @Inject(INSTRUCTOR_REPOSITORY)
    private readonly instructorRepository: InstructorRepositoryInterface,
    @Inject(FILE_UPLOAD_SERVICE)
    private readonly fileUploadService: FileUploadServiceInterface,
  ) {}

  async create(dto: CreateInstructorDto): Promise<InstructorResponseDto> {
    const specialtyUuids = this.dedupe(dto.specialtyUuids ?? []);
    await this.ensureDisciplinesAreValid(specialtyUuids);

    const instructor = new Instructor();
    instructor.name = dto.name;
    instructor.specialtyUuids = specialtyUuids;
    instructor.status = InstructorStatus.Active;
    instructor.gender = dto.gender ?? null;
    instructor.phone = dto.phone ?? null;
    instructor.birthday = dto.birthday ?? null;
    instructor.address = dto.address ?? null;

    const saved = await this.instructorRepository.save(instructor);
    return InstructorResponseDto.fromEntity(saved);
  }

  async findByUuid(uuid: string): Promise<InstructorResponseDto> {
    const instructor = await this.getOrFail(uuid);
    return InstructorResponseDto.fromEntity(instructor);
  }

  async findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<InstructorResponseDto>> {
    const [instructors, total] = await this.instructorRepository.findPaginated(
      page,
      limit,
    );
    const data = instructors.map((i) => InstructorResponseDto.fromEntity(i));
    return PaginatedResponseDto.from(data, total, page, limit);
  }

  async update(
    uuid: string,
    dto: UpdateInstructorDto,
  ): Promise<InstructorResponseDto> {
    const instructor = await this.getOrFail(uuid);

    if (dto.name !== undefined) instructor.name = dto.name;
    if (dto.specialtyUuids !== undefined) {
      const specialtyUuids = this.dedupe(dto.specialtyUuids);
      await this.ensureDisciplinesAreValid(specialtyUuids);
      instructor.specialtyUuids = specialtyUuids;
    }
    if (dto.gender !== undefined) instructor.gender = dto.gender;
    if (dto.phone !== undefined) instructor.phone = dto.phone;
    if (dto.birthday !== undefined) instructor.birthday = dto.birthday;
    if (dto.address !== undefined) instructor.address = dto.address;

    const saved = await this.instructorRepository.save(instructor);
    return InstructorResponseDto.fromEntity(saved);
  }

  async delete(uuid: string): Promise<void> {
    const instructor = await this.getOrFail(uuid);
    await this.instructorRepository.softRemove(instructor);
  }

  activate(uuid: string): Promise<InstructorResponseDto> {
    return this.changeStatus(uuid, InstructorStatus.Active);
  }

  deactivate(uuid: string): Promise<InstructorResponseDto> {
    return this.changeStatus(uuid, InstructorStatus.Inactive);
  }

  async updateAvatar(
    uuid: string,
    avatarUrl: string,
  ): Promise<InstructorResponseDto> {
    const instructor = await this.getOrFail(uuid);
    const previousAvatarUrl = instructor.avatarUrl;
    instructor.avatarUrl = avatarUrl;
    const saved = await this.instructorRepository.save(instructor);
    if (previousAvatarUrl && previousAvatarUrl !== avatarUrl) {
      this.fileUploadService.remove(previousAvatarUrl);
    }
    return InstructorResponseDto.fromEntity(saved);
  }

  private async changeStatus(
    uuid: string,
    status: InstructorStatus,
  ): Promise<InstructorResponseDto> {
    const instructor = await this.getOrFail(uuid);
    if (instructor.status === status) {
      return InstructorResponseDto.fromEntity(instructor);
    }
    instructor.status = status;
    const saved = await this.instructorRepository.save(instructor);
    return InstructorResponseDto.fromEntity(saved);
  }

  private async getOrFail(uuid: string): Promise<Instructor> {
    const instructor = await this.instructorRepository.findByUuid(uuid);
    if (!instructor) {
      throw new NotFoundDomainException(
        `Instructor with uuid ${uuid} not found`,
      );
    }
    return instructor;
  }

  private dedupe(uuids: string[]): string[] {
    return [...new Set(uuids)];
  }

  private async ensureDisciplinesAreValid(uuids: string[]): Promise<void> {
    if (uuids.length === 0) return;
    const activeCount =
      await this.instructorRepository.countActiveDisciplines(uuids);
    if (activeCount !== uuids.length) {
      throw new BadRequestDomainException(
        'One or more disciplines are invalid or inactive',
      );
    }
  }
}

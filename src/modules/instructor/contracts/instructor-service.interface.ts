import { CreateInstructorDto } from '../dto/create-instructor.dto';
import { InstructorResponseDto } from '../dto/instructor-response.dto';
import { UpdateInstructorDto } from '../dto/update-instructor.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

export const INSTRUCTOR_SERVICE = 'INSTRUCTOR_SERVICE';

export interface InstructorServiceInterface {
  create(dto: CreateInstructorDto): Promise<InstructorResponseDto>;
  findByUuid(uuid: string): Promise<InstructorResponseDto>;
  findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<InstructorResponseDto>>;
  update(
    uuid: string,
    dto: UpdateInstructorDto,
  ): Promise<InstructorResponseDto>;
  delete(uuid: string): Promise<void>;
  activate(uuid: string): Promise<InstructorResponseDto>;
  deactivate(uuid: string): Promise<InstructorResponseDto>;
  updateAvatar(uuid: string, avatarUrl: string): Promise<InstructorResponseDto>;
}

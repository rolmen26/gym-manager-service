import { CreateInstructorRankDto } from '../dto/create-instructor-rank.dto';
import { InstructorRankQueryDto } from '../dto/instructor-rank-query.dto';
import { InstructorRankResponseDto } from '../dto/instructor-rank-response.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

export const INSTRUCTOR_RANK_SERVICE = 'INSTRUCTOR_RANK_SERVICE';

export interface InstructorRankServiceInterface {
  create(dto: CreateInstructorRankDto): Promise<InstructorRankResponseDto>;
  findByUuid(uuid: string): Promise<InstructorRankResponseDto>;
  findAll(
    query: InstructorRankQueryDto,
  ): Promise<PaginatedResponseDto<InstructorRankResponseDto>>;
  delete(uuid: string): Promise<void>;
}

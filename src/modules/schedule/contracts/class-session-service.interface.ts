import { ClassSessionQueryDto } from '../dto/class-session-query.dto';
import { ClassSessionResponseDto } from '../dto/class-session-response.dto';
import { CreateClassSessionDto } from '../dto/create-class-session.dto';
import { CreateRecurringSessionsDto } from '../dto/create-recurring-sessions.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

export const CLASS_SESSION_SERVICE = 'CLASS_SESSION_SERVICE';

export interface ClassSessionServiceInterface {
  create(dto: CreateClassSessionDto): Promise<ClassSessionResponseDto>;
  createRecurring(
    dto: CreateRecurringSessionsDto,
  ): Promise<ClassSessionResponseDto[]>;
  findByUuid(uuid: string): Promise<ClassSessionResponseDto>;
  findAll(
    query: ClassSessionQueryDto,
  ): Promise<PaginatedResponseDto<ClassSessionResponseDto>>;
  cancel(uuid: string): Promise<ClassSessionResponseDto>;
}

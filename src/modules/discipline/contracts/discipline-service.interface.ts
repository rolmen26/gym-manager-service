import { CreateDisciplineDto } from '../dto/create-discipline.dto';
import { DisciplineResponseDto } from '../dto/discipline-response.dto';
import { UpdateDisciplineDto } from '../dto/update-discipline.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

export const DISCIPLINE_SERVICE = 'DISCIPLINE_SERVICE';

export interface DisciplineServiceInterface {
  create(dto: CreateDisciplineDto): Promise<DisciplineResponseDto>;
  findByUuid(uuid: string): Promise<DisciplineResponseDto>;
  findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<DisciplineResponseDto>>;
  update(
    uuid: string,
    dto: UpdateDisciplineDto,
  ): Promise<DisciplineResponseDto>;
  delete(uuid: string): Promise<void>;
  activate(uuid: string): Promise<DisciplineResponseDto>;
  deactivate(uuid: string): Promise<DisciplineResponseDto>;
}

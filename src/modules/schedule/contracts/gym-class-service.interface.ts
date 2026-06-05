import { CreateGymClassDto } from '../dto/create-gym-class.dto';
import { GymClassQueryDto } from '../dto/gym-class-query.dto';
import { GymClassResponseDto } from '../dto/gym-class-response.dto';
import { UpdateGymClassDto } from '../dto/update-gym-class.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

export const GYM_CLASS_SERVICE = 'GYM_CLASS_SERVICE';

export interface GymClassServiceInterface {
  create(dto: CreateGymClassDto): Promise<GymClassResponseDto>;
  findByUuid(uuid: string): Promise<GymClassResponseDto>;
  findAll(
    query: GymClassQueryDto,
  ): Promise<PaginatedResponseDto<GymClassResponseDto>>;
  update(uuid: string, dto: UpdateGymClassDto): Promise<GymClassResponseDto>;
  delete(uuid: string): Promise<void>;
  activate(uuid: string): Promise<GymClassResponseDto>;
  deactivate(uuid: string): Promise<GymClassResponseDto>;
}

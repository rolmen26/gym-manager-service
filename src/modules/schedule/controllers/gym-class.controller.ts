import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  GYM_CLASS_SERVICE,
  type GymClassServiceInterface,
} from '../contracts/gym-class-service.interface';
import { CreateGymClassDto } from '../dto/create-gym-class.dto';
import { GymClassQueryDto } from '../dto/gym-class-query.dto';
import { GymClassResponseDto } from '../dto/gym-class-response.dto';
import { UpdateGymClassDto } from '../dto/update-gym-class.dto';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { UserRole } from '../../../shared/enums/user-role.enum';

@ApiTags('gym-classes')
@ApiBearerAuth()
@Roles(UserRole.Admin)
@Controller('gym-classes')
export class GymClassController {
  constructor(
    @Inject(GYM_CLASS_SERVICE)
    private readonly gymClassService: GymClassServiceInterface,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lista clases paginadas (filtrable por category)' })
  findAll(
    @Query() query: GymClassQueryDto,
  ): Promise<PaginatedResponseDto<GymClassResponseDto>> {
    return this.gymClassService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Crea una clase asociada a un instructor activo' })
  create(@Body() dto: CreateGymClassDto): Promise<GymClassResponseDto> {
    return this.gymClassService.create(dto);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Obtiene una clase por su uuid' })
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<GymClassResponseDto> {
    return this.gymClassService.findByUuid(uuid);
  }

  @Patch(':uuid')
  @ApiOperation({ summary: 'Actualiza una clase' })
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: UpdateGymClassDto,
  ): Promise<GymClassResponseDto> {
    return this.gymClassService.update(uuid, dto);
  }

  @Delete(':uuid')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Elimina (soft delete) una clase' })
  remove(@Param('uuid', ParseUUIDPipe) uuid: string): Promise<void> {
    return this.gymClassService.delete(uuid);
  }

  @Patch(':uuid/activate')
  @ApiOperation({ summary: 'Activa una clase' })
  activate(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<GymClassResponseDto> {
    return this.gymClassService.activate(uuid);
  }

  @Patch(':uuid/deactivate')
  @ApiOperation({ summary: 'Desactiva una clase' })
  deactivate(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<GymClassResponseDto> {
    return this.gymClassService.deactivate(uuid);
  }
}

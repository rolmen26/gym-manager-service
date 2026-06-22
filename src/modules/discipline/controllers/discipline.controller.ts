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
  UseInterceptors,
} from '@nestjs/common';
import { CacheInterceptor, CacheKey, CacheTTL } from '@nestjs/cache-manager';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  DISCIPLINE_SERVICE,
  type DisciplineServiceInterface,
} from '../contracts/discipline-service.interface';
import { CreateDisciplineDto } from '../dto/create-discipline.dto';
import { DisciplineResponseDto } from '../dto/discipline-response.dto';
import { UpdateDisciplineDto } from '../dto/update-discipline.dto';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { PaginationDto } from '../../../shared/dto/pagination.dto';
import { UserRole } from '../../../shared/enums/user-role.enum';

@ApiTags('disciplines')
@ApiBearerAuth()
@Roles(UserRole.Admin)
@Controller('disciplines')
export class DisciplineController {
  constructor(
    @Inject(DISCIPLINE_SERVICE)
    private readonly disciplineService: DisciplineServiceInterface,
  ) {}

  @Get()
  @UseInterceptors(CacheInterceptor)
  @CacheKey('disciplines_all')
  @CacheTTL(60000)
  @ApiOperation({ summary: 'Lista disciplinas paginadas' })
  findAll(
    @Query() query: PaginationDto,
  ): Promise<PaginatedResponseDto<DisciplineResponseDto>> {
    return this.disciplineService.findAll(query.page, query.limit);
  }

  @Post()
  @ApiOperation({ summary: 'Crea una disciplina' })
  create(@Body() dto: CreateDisciplineDto): Promise<DisciplineResponseDto> {
    return this.disciplineService.create(dto);
  }

  @Get(':uuid')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(60000)
  @ApiOperation({ summary: 'Obtiene una disciplina por su uuid' })
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<DisciplineResponseDto> {
    return this.disciplineService.findByUuid(uuid);
  }

  @Patch(':uuid')
  @ApiOperation({ summary: 'Actualiza una disciplina' })
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: UpdateDisciplineDto,
  ): Promise<DisciplineResponseDto> {
    return this.disciplineService.update(uuid, dto);
  }

  @Delete(':uuid')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Elimina (soft delete) una disciplina' })
  remove(@Param('uuid', ParseUUIDPipe) uuid: string): Promise<void> {
    return this.disciplineService.delete(uuid);
  }

  @Patch(':uuid/activate')
  @ApiOperation({ summary: 'Activa una disciplina' })
  activate(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<DisciplineResponseDto> {
    return this.disciplineService.activate(uuid);
  }

  @Patch(':uuid/deactivate')
  @ApiOperation({ summary: 'Desactiva una disciplina' })
  deactivate(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<DisciplineResponseDto> {
    return this.disciplineService.deactivate(uuid);
  }
}

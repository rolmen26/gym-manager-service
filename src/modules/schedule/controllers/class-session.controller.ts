import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CLASS_SESSION_SERVICE,
  type ClassSessionServiceInterface,
} from '../contracts/class-session-service.interface';
import { ClassSessionQueryDto } from '../dto/class-session-query.dto';
import { ClassSessionResponseDto } from '../dto/class-session-response.dto';
import { CreateClassSessionDto } from '../dto/create-class-session.dto';
import { CreateRecurringSessionsDto } from '../dto/create-recurring-sessions.dto';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { UserRole } from '../../../shared/enums/user-role.enum';

@ApiTags('class-sessions')
@ApiBearerAuth()
@Roles(UserRole.Admin, UserRole.Staff)
@Controller('class-sessions')
export class ClassSessionController {
  constructor(
    @Inject(CLASS_SESSION_SERVICE)
    private readonly sessionService: ClassSessionServiceInterface,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Lista sesiones paginadas (filtrable por classUuid)',
  })
  findAll(
    @Query() query: ClassSessionQueryDto,
  ): Promise<PaginatedResponseDto<ClassSessionResponseDto>> {
    return this.sessionService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Programa una sesión puntual de una clase' })
  create(@Body() dto: CreateClassSessionDto): Promise<ClassSessionResponseDto> {
    return this.sessionService.create(dto);
  }

  @Post('recurring')
  @ApiOperation({ summary: 'Programa sesiones recurrentes en un rango' })
  createRecurring(
    @Body() dto: CreateRecurringSessionsDto,
  ): Promise<ClassSessionResponseDto[]> {
    return this.sessionService.createRecurring(dto);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Obtiene una sesión por su uuid' })
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<ClassSessionResponseDto> {
    return this.sessionService.findByUuid(uuid);
  }

  @Patch(':uuid/cancel')
  @ApiOperation({ summary: 'Cancela una sesión programada' })
  cancel(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<ClassSessionResponseDto> {
    return this.sessionService.cancel(uuid);
  }
}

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
  INSTRUCTOR_SERVICE,
  type InstructorServiceInterface,
} from '../contracts/instructor-service.interface';
import { CreateInstructorDto } from '../dto/create-instructor.dto';
import { InstructorResponseDto } from '../dto/instructor-response.dto';
import { UpdateInstructorDto } from '../dto/update-instructor.dto';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { PaginationDto } from '../../../shared/dto/pagination.dto';
import { UserRole } from '../../../shared/enums/user-role.enum';

@ApiTags('instructors')
@ApiBearerAuth()
@Roles(UserRole.Admin)
@Controller('instructors')
export class InstructorController {
  constructor(
    @Inject(INSTRUCTOR_SERVICE)
    private readonly instructorService: InstructorServiceInterface,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lista instructores paginados' })
  findAll(
    @Query() query: PaginationDto,
  ): Promise<PaginatedResponseDto<InstructorResponseDto>> {
    return this.instructorService.findAll(query.page, query.limit);
  }

  @Post()
  @ApiOperation({ summary: 'Crea un instructor' })
  create(@Body() dto: CreateInstructorDto): Promise<InstructorResponseDto> {
    return this.instructorService.create(dto);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Obtiene un instructor por su uuid' })
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<InstructorResponseDto> {
    return this.instructorService.findByUuid(uuid);
  }

  @Patch(':uuid')
  @ApiOperation({ summary: 'Actualiza un instructor' })
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: UpdateInstructorDto,
  ): Promise<InstructorResponseDto> {
    return this.instructorService.update(uuid, dto);
  }

  @Delete(':uuid')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Elimina (soft delete) un instructor' })
  remove(@Param('uuid', ParseUUIDPipe) uuid: string): Promise<void> {
    return this.instructorService.delete(uuid);
  }

  @Patch(':uuid/activate')
  @ApiOperation({ summary: 'Activa un instructor' })
  activate(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<InstructorResponseDto> {
    return this.instructorService.activate(uuid);
  }

  @Patch(':uuid/deactivate')
  @ApiOperation({ summary: 'Desactiva un instructor' })
  deactivate(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<InstructorResponseDto> {
    return this.instructorService.deactivate(uuid);
  }
}

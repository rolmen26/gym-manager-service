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
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  INSTRUCTOR_RANK_SERVICE,
  type InstructorRankServiceInterface,
} from '../contracts/instructor-rank-service.interface';
import { CreateInstructorRankDto } from '../dto/create-instructor-rank.dto';
import { InstructorRankQueryDto } from '../dto/instructor-rank-query.dto';
import { InstructorRankResponseDto } from '../dto/instructor-rank-response.dto';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { UserRole } from '../../../shared/enums/user-role.enum';

@ApiTags('instructor-ranks')
@ApiBearerAuth()
@Roles(UserRole.Admin)
@Controller('instructor-ranks')
export class InstructorRankController {
  constructor(
    @Inject(INSTRUCTOR_RANK_SERVICE)
    private readonly instructorRankService: InstructorRankServiceInterface,
  ) {}

  @Get()
  @ApiOperation({
    summary:
      'Lista rangos de instructores paginados (filtrable por instructorUuid y disciplineUuid)',
  })
  findAll(
    @Query() query: InstructorRankQueryDto,
  ): Promise<PaginatedResponseDto<InstructorRankResponseDto>> {
    return this.instructorRankService.findAll(query);
  }

  @Post()
  @ApiOperation({
    summary: 'Otorga un rango/cinturón a un instructor en una disciplina',
  })
  create(
    @Body() dto: CreateInstructorRankDto,
  ): Promise<InstructorRankResponseDto> {
    return this.instructorRankService.create(dto);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Obtiene un rango de instructor por su uuid' })
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<InstructorRankResponseDto> {
    return this.instructorRankService.findByUuid(uuid);
  }

  @Delete(':uuid')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Elimina (soft delete) un rango de instructor' })
  remove(@Param('uuid', ParseUUIDPipe) uuid: string): Promise<void> {
    return this.instructorRankService.delete(uuid);
  }
}

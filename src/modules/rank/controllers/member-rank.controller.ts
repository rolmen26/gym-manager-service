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
  MEMBER_RANK_SERVICE,
  type MemberRankServiceInterface,
} from '../contracts/member-rank-service.interface';
import { CreateMemberRankDto } from '../dto/create-member-rank.dto';
import { MemberRankQueryDto } from '../dto/member-rank-query.dto';
import { MemberRankResponseDto } from '../dto/member-rank-response.dto';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { UserRole } from '../../../shared/enums/user-role.enum';

@ApiTags('member-ranks')
@ApiBearerAuth()
@Roles(UserRole.Admin)
@Controller('member-ranks')
export class MemberRankController {
  constructor(
    @Inject(MEMBER_RANK_SERVICE)
    private readonly memberRankService: MemberRankServiceInterface,
  ) {}

  @Get()
  @ApiOperation({
    summary:
      'Lista rangos de miembros paginados (filtrable por memberUuid y disciplineUuid)',
  })
  findAll(
    @Query() query: MemberRankQueryDto,
  ): Promise<PaginatedResponseDto<MemberRankResponseDto>> {
    return this.memberRankService.findAll(query);
  }

  @Post()
  @ApiOperation({
    summary: 'Otorga un rango/cinturón a un miembro en una disciplina',
  })
  create(@Body() dto: CreateMemberRankDto): Promise<MemberRankResponseDto> {
    return this.memberRankService.create(dto);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Obtiene un rango de miembro por su uuid' })
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<MemberRankResponseDto> {
    return this.memberRankService.findByUuid(uuid);
  }

  @Delete(':uuid')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Elimina (soft delete) un rango de miembro' })
  remove(@Param('uuid', ParseUUIDPipe) uuid: string): Promise<void> {
    return this.memberRankService.delete(uuid);
  }
}

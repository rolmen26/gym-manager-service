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
  MEMBERSHIP_PLAN_SERVICE,
  type MembershipPlanServiceInterface,
} from '../contracts/membership-plan-service.interface';
import { CreateMembershipPlanDto } from '../dto/create-membership-plan.dto';
import { MembershipPlanResponseDto } from '../dto/membership-plan-response.dto';
import { UpdateMembershipPlanDto } from '../dto/update-membership-plan.dto';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { PaginationDto } from '../../../shared/dto/pagination.dto';
import { UserRole } from '../../../shared/enums/user-role.enum';

@ApiTags('membership-plans')
@ApiBearerAuth()
@Roles(UserRole.Admin)
@Controller('membership-plans')
export class MembershipPlanController {
  constructor(
    @Inject(MEMBERSHIP_PLAN_SERVICE)
    private readonly planService: MembershipPlanServiceInterface,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lista planes de membresía paginados' })
  findAll(
    @Query() query: PaginationDto,
  ): Promise<PaginatedResponseDto<MembershipPlanResponseDto>> {
    return this.planService.findAll(query.page, query.limit);
  }

  @Post()
  @ApiOperation({ summary: 'Crea un plan de membresía' })
  create(
    @Body() dto: CreateMembershipPlanDto,
  ): Promise<MembershipPlanResponseDto> {
    return this.planService.create(dto);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Obtiene un plan por su uuid' })
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<MembershipPlanResponseDto> {
    return this.planService.findByUuid(uuid);
  }

  @Patch(':uuid')
  @ApiOperation({ summary: 'Actualiza un plan' })
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: UpdateMembershipPlanDto,
  ): Promise<MembershipPlanResponseDto> {
    return this.planService.update(uuid, dto);
  }

  @Delete(':uuid')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Elimina (soft delete) un plan' })
  remove(@Param('uuid', ParseUUIDPipe) uuid: string): Promise<void> {
    return this.planService.delete(uuid);
  }

  @Patch(':uuid/activate')
  @ApiOperation({ summary: 'Activa un plan' })
  activate(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<MembershipPlanResponseDto> {
    return this.planService.activate(uuid);
  }

  @Patch(':uuid/deactivate')
  @ApiOperation({ summary: 'Desactiva un plan' })
  deactivate(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<MembershipPlanResponseDto> {
    return this.planService.deactivate(uuid);
  }
}

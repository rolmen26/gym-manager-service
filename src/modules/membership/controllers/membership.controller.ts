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
  MEMBERSHIP_SERVICE,
  type MembershipServiceInterface,
} from '../contracts/membership-service.interface';
import { CreateMembershipDto } from '../dto/create-membership.dto';
import { MembershipQueryDto } from '../dto/membership-query.dto';
import { MembershipResponseDto } from '../dto/membership-response.dto';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { UserRole } from '../../../shared/enums/user-role.enum';

@ApiTags('memberships')
@ApiBearerAuth()
@Roles(UserRole.Admin, UserRole.Staff)
@Controller('memberships')
export class MembershipController {
  constructor(
    @Inject(MEMBERSHIP_SERVICE)
    private readonly membershipService: MembershipServiceInterface,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Lista membresías paginadas (filtrable por memberUuid)',
  })
  findAll(
    @Query() query: MembershipQueryDto,
  ): Promise<PaginatedResponseDto<MembershipResponseDto>> {
    return this.membershipService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Crea una membresía para un miembro' })
  create(@Body() dto: CreateMembershipDto): Promise<MembershipResponseDto> {
    return this.membershipService.create(dto);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Obtiene una membresía por su uuid' })
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<MembershipResponseDto> {
    return this.membershipService.findByUuid(uuid);
  }

  @Patch(':uuid/cancel')
  @ApiOperation({ summary: 'Cancela una membresía' })
  cancel(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<MembershipResponseDto> {
    return this.membershipService.cancel(uuid);
  }

  @Patch(':uuid/freeze')
  @ApiOperation({ summary: 'Congela una membresía activa' })
  freeze(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<MembershipResponseDto> {
    return this.membershipService.freeze(uuid);
  }

  @Patch(':uuid/unfreeze')
  @ApiOperation({ summary: 'Descongela una membresía congelada' })
  unfreeze(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<MembershipResponseDto> {
    return this.membershipService.unfreeze(uuid);
  }
}

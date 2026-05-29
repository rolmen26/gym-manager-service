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
  ATTENDANCE_SERVICE,
  type AttendanceServiceInterface,
} from '../contracts/attendance-service.interface';
import { AttendanceQueryDto } from '../dto/attendance-query.dto';
import { AttendanceResponseDto } from '../dto/attendance-response.dto';
import { CheckInDto } from '../dto/check-in.dto';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { UserRole } from '../../../shared/enums/user-role.enum';

@ApiTags('attendances')
@ApiBearerAuth()
@Roles(UserRole.Admin, UserRole.Staff)
@Controller('attendances')
export class AttendanceController {
  constructor(
    @Inject(ATTENDANCE_SERVICE)
    private readonly attendanceService: AttendanceServiceInterface,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Lista asistencias paginadas (filtrable por memberUuid)',
  })
  findAll(
    @Query() query: AttendanceQueryDto,
  ): Promise<PaginatedResponseDto<AttendanceResponseDto>> {
    return this.attendanceService.findAll(query);
  }

  @Post('check-in')
  @ApiOperation({ summary: 'Registra el ingreso de un miembro' })
  checkIn(@Body() dto: CheckInDto): Promise<AttendanceResponseDto> {
    return this.attendanceService.checkIn(dto);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Obtiene una asistencia por su uuid' })
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<AttendanceResponseDto> {
    return this.attendanceService.findByUuid(uuid);
  }

  @Patch(':uuid/check-out')
  @ApiOperation({ summary: 'Registra la salida de un miembro' })
  checkOut(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<AttendanceResponseDto> {
    return this.attendanceService.checkOut(uuid);
  }
}

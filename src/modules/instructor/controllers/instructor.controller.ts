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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { BadRequestDomainException } from '../../../shared/exceptions/domain.exception';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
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
import {
  avatarDiskStorage,
  AVATAR_SIZE_LIMIT,
  imageFileFilter,
} from '../../file-upload/utils/avatar-storage';
import {
  FILE_UPLOAD_SERVICE,
  type FileUploadServiceInterface,
} from '../../file-upload/contracts/file-upload-service.interface';

@ApiTags('instructors')
@ApiBearerAuth()
@Roles(UserRole.Admin)
@Controller('instructors')
export class InstructorController {
  constructor(
    @Inject(INSTRUCTOR_SERVICE)
    private readonly instructorService: InstructorServiceInterface,
    @Inject(FILE_UPLOAD_SERVICE)
    private readonly fileUploadService: FileUploadServiceInterface,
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

  @Patch(':uuid/avatar')
  @ApiOperation({ summary: 'Sube o reemplaza el avatar de un instructor' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: avatarDiskStorage,
      fileFilter: imageFileFilter,
      limits: { fileSize: AVATAR_SIZE_LIMIT },
    }),
  )
  async uploadAvatar(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<InstructorResponseDto> {
    if (!file) throw new BadRequestDomainException('Avatar file is required');
    const url = this.fileUploadService.getPublicUrl(file);
    try {
      return await this.instructorService.updateAvatar(uuid, url);
    } catch (error) {
      // El archivo ya está en disco: si la actualización falla, lo limpiamos.
      this.fileUploadService.remove(url);
      throw error;
    }
  }
}

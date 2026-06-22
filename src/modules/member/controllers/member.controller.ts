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
  MEMBER_SERVICE,
  type MemberServiceInterface,
} from '../contracts/member-service.interface';
import { CreateMemberDto } from '../dto/create-member.dto';
import { MemberResponseDto } from '../dto/member-response.dto';
import { UpdateMemberDto } from '../dto/update-member.dto';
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

@ApiTags('members')
@ApiBearerAuth()
@Roles(UserRole.Admin, UserRole.Staff)
@Controller('members')
export class MemberController {
  constructor(
    @Inject(MEMBER_SERVICE)
    private readonly memberService: MemberServiceInterface,
    @Inject(FILE_UPLOAD_SERVICE)
    private readonly fileUploadService: FileUploadServiceInterface,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lista miembros paginados' })
  findAll(
    @Query() query: PaginationDto,
  ): Promise<PaginatedResponseDto<MemberResponseDto>> {
    return this.memberService.findAll(query.page, query.limit);
  }

  @Post()
  @ApiOperation({ summary: 'Crea un miembro' })
  create(@Body() dto: CreateMemberDto): Promise<MemberResponseDto> {
    return this.memberService.create(dto);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Obtiene un miembro por su uuid' })
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<MemberResponseDto> {
    return this.memberService.findByUuid(uuid);
  }

  @Patch(':uuid')
  @ApiOperation({ summary: 'Actualiza un miembro' })
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: UpdateMemberDto,
  ): Promise<MemberResponseDto> {
    return this.memberService.update(uuid, dto);
  }

  @Delete(':uuid')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Elimina (soft delete) un miembro' })
  remove(@Param('uuid', ParseUUIDPipe) uuid: string): Promise<void> {
    return this.memberService.delete(uuid);
  }

  @Patch(':uuid/activate')
  @ApiOperation({ summary: 'Activa un miembro' })
  activate(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<MemberResponseDto> {
    return this.memberService.activate(uuid);
  }

  @Patch(':uuid/deactivate')
  @ApiOperation({ summary: 'Desactiva un miembro' })
  deactivate(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<MemberResponseDto> {
    return this.memberService.deactivate(uuid);
  }

  @Patch(':uuid/avatar')
  @ApiOperation({ summary: 'Sube o reemplaza el avatar de un miembro' })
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
  ): Promise<MemberResponseDto> {
    if (!file) throw new BadRequestDomainException('Avatar file is required');
    const url = this.fileUploadService.getPublicUrl(file);
    try {
      return await this.memberService.updateAvatar(uuid, url);
    } catch (error) {
      // El archivo ya está en disco: si la actualización falla, lo limpiamos.
      this.fileUploadService.remove(url);
      throw error;
    }
  }
}

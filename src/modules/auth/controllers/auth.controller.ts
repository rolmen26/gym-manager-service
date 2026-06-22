import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Patch,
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
  AUTH_SERVICE,
  type AuthServiceInterface,
} from '../contracts/auth-service.interface';
import { LoginRequestDto } from '../dto/login-request.dto';
import { RefreshRequestDto } from '../dto/refresh-request.dto';
import { TokenResponseDto } from '../dto/token-response.dto';
import { UserResponseDto } from '../dto/user-response.dto';
import { Public } from '../../../shared/decorators/public.decorator';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../../shared/decorators/current-user.decorator';
import {
  avatarDiskStorage,
  AVATAR_SIZE_LIMIT,
  imageFileFilter,
} from '../../file-upload/utils/avatar-storage';
import {
  FILE_UPLOAD_SERVICE,
  type FileUploadServiceInterface,
} from '../../file-upload/contracts/file-upload-service.interface';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AUTH_SERVICE)
    private readonly authService: AuthServiceInterface,
    @Inject(FILE_UPLOAD_SERVICE)
    private readonly fileUploadService: FileUploadServiceInterface,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Autentica un usuario y devuelve los tokens' })
  login(@Body() dto: LoginRequestDto): Promise<TokenResponseDto> {
    return this.authService.login(dto);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Genera un nuevo access token a partir del refresh',
  })
  refresh(@Body() dto: RefreshRequestDto): Promise<TokenResponseDto> {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cierra la sesión (el cliente descarta los tokens)',
  })
  logout(): void {}

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Devuelve los datos del usuario autenticado' })
  me(@CurrentUser() user: AuthenticatedUser): Promise<UserResponseDto> {
    return this.authService.getProfile(user.id);
  }

  @Patch('me/avatar')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Sube o reemplaza el avatar del usuario autenticado',
  })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: avatarDiskStorage,
      fileFilter: imageFileFilter,
      limits: { fileSize: AVATAR_SIZE_LIMIT },
    }),
  )
  async uploadMyAvatar(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<UserResponseDto> {
    if (!file) throw new BadRequestDomainException('Avatar file is required');
    const url = this.fileUploadService.getPublicUrl(file);
    try {
      return await this.authService.updateMyAvatar(user.id, url);
    } catch (error) {
      // El archivo ya está en disco: si la actualización falla, lo limpiamos.
      this.fileUploadService.remove(url);
      throw error;
    }
  }
}

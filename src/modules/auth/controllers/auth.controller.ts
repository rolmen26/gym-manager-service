import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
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

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AUTH_SERVICE)
    private readonly authService: AuthServiceInterface,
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
}

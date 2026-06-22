import { LoginRequestDto } from '../dto/login-request.dto';
import { TokenResponseDto } from '../dto/token-response.dto';
import { UserResponseDto } from '../dto/user-response.dto';

export const AUTH_SERVICE = 'AUTH_SERVICE';

export interface AuthServiceInterface {
  login(dto: LoginRequestDto): Promise<TokenResponseDto>;
  refresh(refreshToken: string): Promise<TokenResponseDto>;
  getProfile(userId: string): Promise<UserResponseDto>;
  updateMyAvatar(userUuid: string, avatarUrl: string): Promise<UserResponseDto>;
}

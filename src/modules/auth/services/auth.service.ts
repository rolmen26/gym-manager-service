import { Inject, Injectable } from '@nestjs/common';
import { UnauthorizedDomainException } from '../../../shared/exceptions/domain.exception';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthServiceInterface } from '../contracts/auth-service.interface';
import { LoginRequestDto } from '../dto/login-request.dto';
import { TokenResponseDto } from '../dto/token-response.dto';
import { UserResponseDto } from '../dto/user-response.dto';
import { User } from '../entities/user.entity';
import {
  USER_REPOSITORY,
  type UserRepositoryInterface,
} from '../repositories/user-repository.interface';
import { JwtPayload } from '../strategies/jwt-payload.interface';
import {
  FILE_UPLOAD_SERVICE,
  type FileUploadServiceInterface,
} from '../../file-upload/contracts/file-upload-service.interface';

@Injectable()
export class AuthService implements AuthServiceInterface {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryInterface,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(FILE_UPLOAD_SERVICE)
    private readonly fileUploadService: FileUploadServiceInterface,
  ) {}

  async login(dto: LoginRequestDto): Promise<TokenResponseDto> {
    const user = await this.userRepository.findByEmailWithPassword(dto.email);
    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedDomainException('Invalid credentials');
    }

    return this.issueTokens(user);
  }

  async refresh(refreshToken: string): Promise<TokenResponseDto> {
    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedDomainException('Invalid refresh token');
    }

    const user = await this.userRepository.findByUuid(payload.sub);
    if (!user) {
      throw new UnauthorizedDomainException('Invalid refresh token');
    }

    const accessToken = await this.signAccessToken(user);
    return { accessToken };
  }

  async getProfile(userUuid: string): Promise<UserResponseDto> {
    const user = await this.userRepository.findByUuid(userUuid);
    if (!user) {
      throw new UnauthorizedDomainException('User not found');
    }

    return UserResponseDto.fromEntity(user);
  }

  async updateMyAvatar(
    userUuid: string,
    avatarUrl: string,
  ): Promise<UserResponseDto> {
    const user = await this.userRepository.findByUuid(userUuid);
    if (!user) {
      throw new UnauthorizedDomainException('User not found');
    }
    const previousAvatarUrl = user.avatarUrl;
    user.avatarUrl = avatarUrl;
    const saved = await this.userRepository.save(user);
    if (previousAvatarUrl && previousAvatarUrl !== avatarUrl) {
      this.fileUploadService.remove(previousAvatarUrl);
    }
    return UserResponseDto.fromEntity(saved);
  }

  private async issueTokens(user: User): Promise<TokenResponseDto> {
    const [accessToken, refreshToken] = await Promise.all([
      this.signAccessToken(user),
      this.signRefreshToken(user),
    ]);

    return { accessToken, refreshToken };
  }

  private signAccessToken(user: User): Promise<string> {
    return this.jwtService.signAsync(this.buildPayload(user), {
      secret: this.configService.getOrThrow<string>('JWT_SECRET'),
      expiresIn: this.expiresIn('JWT_EXPIRES_IN'),
    });
  }

  private signRefreshToken(user: User): Promise<string> {
    return this.jwtService.signAsync(this.buildPayload(user), {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.expiresIn('JWT_REFRESH_EXPIRES_IN'),
    });
  }

  private expiresIn(key: string): JwtSignOptions['expiresIn'] {
    return this.configService.getOrThrow<string>(
      key,
    ) as JwtSignOptions['expiresIn'];
  }

  private buildPayload(user: User): JwtPayload {
    return { sub: user.uuid, email: user.email, role: user.role };
  }
}

import { UnauthorizedDomainException } from '../../../../src/shared/exceptions/domain.exception';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../../../../src/modules/auth/entities/user.entity';
import { UserRepositoryInterface } from '../../../../src/modules/auth/repositories/user-repository.interface';
import { AuthService } from '../../../../src/modules/auth/services/auth.service';
import { UserRole } from '../../../../src/shared/enums/user-role.enum';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let userRepository: jest.Mocked<UserRepositoryInterface>;
  let jwtService: jest.Mocked<Pick<JwtService, 'signAsync' | 'verifyAsync'>>;
  let configService: { getOrThrow: jest.Mock };
  let fileUploadService: { getPublicUrl: jest.Mock; remove: jest.Mock };

  const buildUser = (): User => {
    const user = new User();
    user.id = '1';
    user.uuid = '11111111-1111-1111-1111-111111111111';
    user.email = 'admin@gymapp.com';
    user.password = 'hashed-password';
    user.firstName = 'Admin';
    user.lastName = 'User';
    user.role = UserRole.Admin;
    user.createdAt = new Date('2026-01-01T00:00:00Z');
    user.updatedAt = new Date('2026-01-01T00:00:00Z');
    return user;
  };

  beforeEach(() => {
    userRepository = {
      findByUuid: jest.fn(),
      findByEmailWithPassword: jest.fn(),
      save: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn(),
      verifyAsync: jest.fn(),
    };
    configService = {
      getOrThrow: jest.fn((key: string) => {
        const env: Record<string, string> = {
          JWT_SECRET: 'access-secret',
          JWT_REFRESH_SECRET: 'refresh-secret',
          JWT_EXPIRES_IN: '3600s',
          JWT_REFRESH_EXPIRES_IN: '7d',
        };
        return env[key];
      }),
    };

    fileUploadService = { getPublicUrl: jest.fn(), remove: jest.fn() };

    service = new AuthService(
      userRepository,
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
      fileUploadService,
    );
  });

  describe('login', () => {
    it('returns access and refresh tokens on valid credentials', async () => {
      const user = buildUser();
      userRepository.findByEmailWithPassword.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtService.signAsync
        .mockResolvedValueOnce('access-token')
        .mockResolvedValueOnce('refresh-token');

      const result = await service.login({
        email: 'admin@gymapp.com',
        password: 'secret123',
      });

      expect(result).toEqual({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });
      expect(userRepository.findByEmailWithPassword).toHaveBeenCalledWith(
        'admin@gymapp.com',
      );
      expect(bcrypt.compare).toHaveBeenCalledWith(
        'secret123',
        'hashed-password',
      );
      expect(jwtService.signAsync).toHaveBeenCalledTimes(2);
      expect(jwtService.signAsync).toHaveBeenNthCalledWith(
        1,
        { sub: user.uuid, email: user.email, role: user.role },
        { secret: 'access-secret', expiresIn: '3600s' },
      );
      expect(jwtService.signAsync).toHaveBeenNthCalledWith(
        2,
        { sub: user.uuid, email: user.email, role: user.role },
        { secret: 'refresh-secret', expiresIn: '7d' },
      );
    });

    it('throws UnauthorizedDomainException when user is not found', async () => {
      userRepository.findByEmailWithPassword.mockResolvedValue(null);

      await expect(
        service.login({ email: 'ghost@gymapp.com', password: 'secret123' }),
      ).rejects.toBeInstanceOf(UnauthorizedDomainException);
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedDomainException when password does not match', async () => {
      userRepository.findByEmailWithPassword.mockResolvedValue(buildUser());
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({ email: 'admin@gymapp.com', password: 'wrong' }),
      ).rejects.toBeInstanceOf(UnauthorizedDomainException);
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });
  });

  describe('refresh', () => {
    it('issues a new access token when the refresh token is valid', async () => {
      const user = buildUser();
      jwtService.verifyAsync.mockResolvedValue({
        sub: user.uuid,
        email: user.email,
        role: user.role,
      });
      userRepository.findByUuid.mockResolvedValue(user);
      jwtService.signAsync.mockResolvedValue('new-access-token');

      const result = await service.refresh('refresh.token.value');

      expect(result).toEqual({ accessToken: 'new-access-token' });
      expect(jwtService.verifyAsync).toHaveBeenCalledWith(
        'refresh.token.value',
        {
          secret: 'refresh-secret',
        },
      );
      expect(userRepository.findByUuid).toHaveBeenCalledWith(user.uuid);
    });

    it('throws UnauthorizedDomainException when the refresh token is invalid', async () => {
      jwtService.verifyAsync.mockRejectedValue(new Error('invalid'));

      await expect(service.refresh('bad.token')).rejects.toBeInstanceOf(
        UnauthorizedDomainException,
      );
      expect(userRepository.findByUuid).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedDomainException when the user no longer exists', async () => {
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'missing-uuid',
        email: 'x@x.com',
        role: UserRole.Member,
      });
      userRepository.findByUuid.mockResolvedValue(null);

      await expect(service.refresh('any.token')).rejects.toBeInstanceOf(
        UnauthorizedDomainException,
      );
    });
  });

  describe('getProfile', () => {
    it('returns the user profile DTO using the uuid as id', async () => {
      const user = buildUser();
      userRepository.findByUuid.mockResolvedValue(user);

      const dto = await service.getProfile(user.uuid);

      expect(dto).toEqual({
        id: user.uuid,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        avatarUrl: null,
      });
    });

    it('throws UnauthorizedDomainException when the user is missing', async () => {
      userRepository.findByUuid.mockResolvedValue(null);

      await expect(service.getProfile('missing')).rejects.toBeInstanceOf(
        UnauthorizedDomainException,
      );
    });
  });
});

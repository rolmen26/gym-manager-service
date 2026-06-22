import {
  Inject,
  Injectable,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { MemberServiceInterface } from '../contracts/member-service.interface';
import { CreateMemberDto } from '../dto/create-member.dto';
import { MemberResponseDto } from '../dto/member-response.dto';
import { UpdateMemberDto } from '../dto/update-member.dto';
import { Member } from '../entities/member.entity';
import { MemberStatus } from '../enums/member-status.enum';
import { MemberCreatedEvent } from '../events/member-created.event';
import {
  BadRequestDomainException,
  NotFoundDomainException,
} from '../../../shared/exceptions/domain.exception';
import {
  MEMBER_REPOSITORY,
  type MemberRepositoryInterface,
} from '../repositories/member-repository.interface';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import {
  FILE_UPLOAD_SERVICE,
  type FileUploadServiceInterface,
} from '../../file-upload/contracts/file-upload-service.interface';

@Injectable()
export class MemberService implements MemberServiceInterface {
  constructor(
    @Inject(MEMBER_REPOSITORY)
    private readonly memberRepository: MemberRepositoryInterface,
    private readonly eventEmitter: EventEmitter2,
    @Inject(FILE_UPLOAD_SERVICE)
    private readonly fileUploadService: FileUploadServiceInterface,
  ) {}

  async create(dto: CreateMemberDto): Promise<MemberResponseDto> {
    await this.ensureEmailIsFree(dto.email);

    const member = new Member();
    member.firstName = dto.firstName;
    member.lastName = dto.lastName;
    member.email = dto.email;
    member.status = MemberStatus.Active;
    member.gender = dto.gender ?? null;
    member.phone = dto.phone ?? null;
    member.birthday = dto.birthday ?? null;
    member.address = dto.address ?? null;
    member.emergencyContacts = dto.emergencyContacts ?? [];

    const saved = await this.memberRepository.save(member);

    this.eventEmitter.emit(
      MemberCreatedEvent.eventName,
      new MemberCreatedEvent(
        saved.uuid,
        saved.email,
        saved.firstName,
        saved.lastName,
      ),
    );

    return MemberResponseDto.fromEntity(saved);
  }

  async findByUuid(uuid: string): Promise<MemberResponseDto> {
    const member = await this.getOrFail(uuid);
    return MemberResponseDto.fromEntity(member);
  }

  async findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<MemberResponseDto>> {
    const [members, total] = await this.memberRepository.findPaginated(
      page,
      limit,
    );
    const data = members.map((m) => MemberResponseDto.fromEntity(m));
    return PaginatedResponseDto.from(data, total, page, limit);
  }

  async update(uuid: string, dto: UpdateMemberDto): Promise<MemberResponseDto> {
    const member = await this.getOrFail(uuid);

    if (dto.email && dto.email !== member.email) {
      await this.ensureEmailIsFree(dto.email);
      member.email = dto.email;
    }
    if (dto.firstName !== undefined) member.firstName = dto.firstName;
    if (dto.lastName !== undefined) member.lastName = dto.lastName;
    if (dto.gender !== undefined) member.gender = dto.gender;
    if (dto.phone !== undefined) member.phone = dto.phone;
    if (dto.birthday !== undefined) member.birthday = dto.birthday;
    if (dto.address !== undefined) member.address = dto.address;
    if (dto.emergencyContacts !== undefined) {
      member.emergencyContacts = dto.emergencyContacts;
    }

    const saved = await this.memberRepository.save(member);
    return MemberResponseDto.fromEntity(saved);
  }

  async delete(uuid: string): Promise<void> {
    const member = await this.getOrFail(uuid);
    await this.memberRepository.softRemove(member);
  }

  activate(uuid: string): Promise<MemberResponseDto> {
    return this.changeStatus(uuid, MemberStatus.Active);
  }

  deactivate(uuid: string): Promise<MemberResponseDto> {
    return this.changeStatus(uuid, MemberStatus.Inactive);
  }

  async updateAvatar(
    uuid: string,
    avatarUrl: string,
  ): Promise<MemberResponseDto> {
    const member = await this.getOrFail(uuid);
    const previousAvatarUrl = member.avatarUrl;
    member.avatarUrl = avatarUrl;
    const saved = await this.memberRepository.save(member);
    if (previousAvatarUrl && previousAvatarUrl !== avatarUrl) {
      this.fileUploadService.remove(previousAvatarUrl);
    }
    return MemberResponseDto.fromEntity(saved);
  }

  private async changeStatus(
    uuid: string,
    status: MemberStatus,
  ): Promise<MemberResponseDto> {
    const member = await this.getOrFail(uuid);
    if (member.status === status) {
      return MemberResponseDto.fromEntity(member);
    }
    member.status = status;
    const saved = await this.memberRepository.save(member);
    return MemberResponseDto.fromEntity(saved);
  }

  private async getOrFail(uuid: string): Promise<Member> {
    const member = await this.memberRepository.findByUuid(uuid);
    if (!member) {
      throw new NotFoundDomainException(`Member with uuid ${uuid} not found`);
    }
    return member;
  }

  private async ensureEmailIsFree(email: string): Promise<void> {
    const exists = await this.memberRepository.findByEmail(email);
    if (exists) {
      throw new BadRequestDomainException('Email is already in use');
    }
  }
}

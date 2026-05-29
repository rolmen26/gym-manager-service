import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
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
  MEMBER_REPOSITORY,
  type MemberRepositoryInterface,
} from '../repositories/member-repository.interface';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

@Injectable()
export class MemberService implements MemberServiceInterface {
  constructor(
    @Inject(MEMBER_REPOSITORY)
    private readonly memberRepository: MemberRepositoryInterface,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreateMemberDto): Promise<MemberResponseDto> {
    await this.ensureEmailIsFree(dto.email);

    const member = new Member();
    member.firstName = dto.firstName;
    member.lastName = dto.lastName;
    member.email = dto.email;
    member.status = MemberStatus.Active;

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

  async update(
    uuid: string,
    dto: UpdateMemberDto,
  ): Promise<MemberResponseDto> {
    const member = await this.getOrFail(uuid);

    if (dto.email && dto.email !== member.email) {
      await this.ensureEmailIsFree(dto.email);
      member.email = dto.email;
    }
    if (dto.firstName !== undefined) member.firstName = dto.firstName;
    if (dto.lastName !== undefined) member.lastName = dto.lastName;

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
      throw new NotFoundException(`Member with uuid ${uuid} not found`);
    }
    return member;
  }

  private async ensureEmailIsFree(email: string): Promise<void> {
    const existing = await this.memberRepository.findByEmail(email);
    if (existing) {
      throw new BadRequestException('Email is already in use');
    }
  }
}

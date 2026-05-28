import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Member } from '../entities/member.entity';
import { MemberRepositoryInterface } from './member-repository.interface';

@Injectable()
export class MemberRepository implements MemberRepositoryInterface {
  constructor(
    @InjectRepository(Member)
    private readonly repo: Repository<Member>,
  ) {}

  findByUuid(uuid: string): Promise<Member | null> {
    return this.repo.findOneBy({ uuid });
  }

  findByEmail(email: string): Promise<Member | null> {
    return this.repo.findOneBy({ email });
  }

  findPaginated(page: number, limit: number): Promise<[Member[], number]> {
    return this.repo.findAndCount({
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  save(member: Member): Promise<Member> {
    return this.repo.save(member);
  }

  async softRemove(member: Member): Promise<void> {
    await this.repo.softRemove(member);
  }
}

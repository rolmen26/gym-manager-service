import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Discipline } from '../entities/discipline.entity';
import { DisciplineRepositoryInterface } from './discipline-repository.interface';

@Injectable()
export class DisciplineRepository implements DisciplineRepositoryInterface {
  constructor(
    @InjectRepository(Discipline)
    private readonly repo: Repository<Discipline>,
  ) {}

  findByUuid(uuid: string): Promise<Discipline | null> {
    return this.repo.findOneBy({ uuid });
  }

  findByName(name: string): Promise<Discipline | null> {
    return this.repo.findOneBy({ name });
  }

  findPaginated(page: number, limit: number): Promise<[Discipline[], number]> {
    return this.repo.findAndCount({
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  save(discipline: Discipline): Promise<Discipline> {
    return this.repo.save(discipline);
  }

  async softRemove(discipline: Discipline): Promise<void> {
    await this.repo.softRemove(discipline);
  }
}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DISCIPLINE_SERVICE } from './contracts/discipline-service.interface';
import { DisciplineController } from './controllers/discipline.controller';
import { Discipline } from './entities/discipline.entity';
import { DISCIPLINE_REPOSITORY } from './repositories/discipline-repository.interface';
import { DisciplineRepository } from './repositories/discipline.repository';
import { DisciplineService } from './services/discipline.service';

@Module({
  imports: [TypeOrmModule.forFeature([Discipline])],
  controllers: [DisciplineController],
  providers: [
    { provide: DISCIPLINE_SERVICE, useClass: DisciplineService },
    { provide: DISCIPLINE_REPOSITORY, useClass: DisciplineRepository },
  ],
  exports: [DISCIPLINE_SERVICE],
})
export class DisciplineModule {}

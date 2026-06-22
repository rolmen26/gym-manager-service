import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { INSTRUCTOR_RANK_SERVICE } from './contracts/instructor-rank-service.interface';
import { MEMBER_RANK_SERVICE } from './contracts/member-rank-service.interface';
import { InstructorRankController } from './controllers/instructor-rank.controller';
import { MemberRankController } from './controllers/member-rank.controller';
import { InstructorRank } from './entities/instructor-rank.entity';
import { MemberRank } from './entities/member-rank.entity';
import { INSTRUCTOR_RANK_REPOSITORY } from './repositories/instructor-rank-repository.interface';
import { InstructorRankRepository } from './repositories/instructor-rank.repository';
import { MEMBER_RANK_REPOSITORY } from './repositories/member-rank-repository.interface';
import { MemberRankRepository } from './repositories/member-rank.repository';
import { InstructorRankService } from './services/instructor-rank.service';
import { MemberRankService } from './services/member-rank.service';

@Module({
  imports: [TypeOrmModule.forFeature([MemberRank, InstructorRank])],
  controllers: [MemberRankController, InstructorRankController],
  providers: [
    { provide: MEMBER_RANK_SERVICE, useClass: MemberRankService },
    { provide: MEMBER_RANK_REPOSITORY, useClass: MemberRankRepository },
    { provide: INSTRUCTOR_RANK_SERVICE, useClass: InstructorRankService },
    { provide: INSTRUCTOR_RANK_REPOSITORY, useClass: InstructorRankRepository },
  ],
})
export class RankModule {}

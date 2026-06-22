import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MEMBER_SERVICE } from './contracts/member-service.interface';
import { MemberController } from './controllers/member.controller';
import { Member } from './entities/member.entity';
import { MEMBER_REPOSITORY } from './repositories/member-repository.interface';
import { MemberRepository } from './repositories/member.repository';
import { MemberService } from './services/member.service';
import { FileUploadModule } from '../file-upload/file-upload.module';

@Module({
  imports: [TypeOrmModule.forFeature([Member]), FileUploadModule],
  controllers: [MemberController],
  providers: [
    { provide: MEMBER_SERVICE, useClass: MemberService },
    { provide: MEMBER_REPOSITORY, useClass: MemberRepository },
  ],
  exports: [MEMBER_SERVICE],
})
export class MemberModule {}

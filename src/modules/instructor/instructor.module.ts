import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { INSTRUCTOR_SERVICE } from './contracts/instructor-service.interface';
import { InstructorController } from './controllers/instructor.controller';
import { Instructor } from './entities/instructor.entity';
import { INSTRUCTOR_REPOSITORY } from './repositories/instructor-repository.interface';
import { InstructorRepository } from './repositories/instructor.repository';
import { InstructorService } from './services/instructor.service';
import { FileUploadModule } from '../file-upload/file-upload.module';

@Module({
  imports: [TypeOrmModule.forFeature([Instructor]), FileUploadModule],
  controllers: [InstructorController],
  providers: [
    { provide: INSTRUCTOR_SERVICE, useClass: InstructorService },
    { provide: INSTRUCTOR_REPOSITORY, useClass: InstructorRepository },
  ],
  exports: [INSTRUCTOR_SERVICE],
})
export class InstructorModule {}

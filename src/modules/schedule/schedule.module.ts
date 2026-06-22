import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CLASS_SESSION_SERVICE } from './contracts/class-session-service.interface';
import { GYM_CLASS_SERVICE } from './contracts/gym-class-service.interface';
import { ClassSessionController } from './controllers/class-session.controller';
import { GymClassController } from './controllers/gym-class.controller';
import { ClassSession } from './entities/class-session.entity';
import { GymClass } from './entities/gym-class.entity';
import { CLASS_SESSION_REPOSITORY } from './repositories/class-session-repository.interface';
import { ClassSessionRepository } from './repositories/class-session.repository';
import { GYM_CLASS_REPOSITORY } from './repositories/gym-class-repository.interface';
import { GymClassRepository } from './repositories/gym-class.repository';
import { ClassSessionService } from './services/class-session.service';
import { GymClassService } from './services/gym-class.service';

@Module({
  imports: [TypeOrmModule.forFeature([GymClass, ClassSession])],
  controllers: [GymClassController, ClassSessionController],
  providers: [
    { provide: GYM_CLASS_SERVICE, useClass: GymClassService },
    { provide: GYM_CLASS_REPOSITORY, useClass: GymClassRepository },
    { provide: CLASS_SESSION_SERVICE, useClass: ClassSessionService },
    { provide: CLASS_SESSION_REPOSITORY, useClass: ClassSessionRepository },
  ],
  exports: [GYM_CLASS_SERVICE, CLASS_SESSION_SERVICE],
})
export class ScheduleModule {}

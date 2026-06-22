import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Contract } from './entities/contract.entity';
import { CONTRACT_SERVICE } from './contracts/contract-service.interface';
import { ContractService } from './services/contract.service';
import { CONTRACT_REPOSITORY } from './repositories/contract-repository.interface';
import { ContractRepository } from './repositories/contract.repository';
import { ContractController } from './controllers/contract.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Contract])],
  controllers: [ContractController],
  providers: [
    { provide: CONTRACT_SERVICE, useClass: ContractService },
    { provide: CONTRACT_REPOSITORY, useClass: ContractRepository },
  ],
  exports: [CONTRACT_SERVICE],
})
export class ContractModule {}

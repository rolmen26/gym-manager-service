import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  CONTRACT_SERVICE,
  type ContractServiceInterface,
} from '../contracts/contract-service.interface';
import { CreateContractDto } from '../dto/create-contract.dto';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { UserRole } from '../../../shared/enums/user-role.enum';
import { PaginationDto } from '../../../shared/dto/pagination.dto';

@ApiTags('Contracts')
@Controller('contracts')
@Roles(UserRole.Admin, UserRole.Staff)
export class ContractController {
  constructor(
    @Inject(CONTRACT_SERVICE)
    private readonly contractService: ContractServiceInterface,
  ) {}

  @Post()
  create(@Body() dto: CreateContractDto) {
    return this.contractService.create(dto);
  }

  @Get()
  findAll(
    @Query() query: PaginationDto,
    @Query('memberUuid') memberUuid?: string,
  ) {
    if (memberUuid) {
      return this.contractService.findByMember(
        memberUuid,
        query.page,
        query.limit,
      );
    }
    return this.contractService.findAll(query.page, query.limit);
  }

  @Get(':uuid')
  findOne(@Param('uuid', ParseUUIDPipe) uuid: string) {
    return this.contractService.findByUuid(uuid);
  }

  @Patch(':uuid/terminate')
  terminate(@Param('uuid', ParseUUIDPipe) uuid: string) {
    return this.contractService.terminate(uuid);
  }
}

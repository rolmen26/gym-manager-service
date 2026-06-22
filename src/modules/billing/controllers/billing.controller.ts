import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import {
  BILLING_SERVICE,
  type BillingServiceInterface,
} from '../contracts/billing-service.interface';
import { CreateInvoiceDto } from '../dto/create-invoice.dto';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { PaginationDto } from '../../../shared/dto/pagination.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../shared/guards/roles.guard';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { UserRole } from '../../../shared/enums/user-role.enum';

@ApiTags('Billing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class BillingController {
  constructor(
    @Inject(BILLING_SERVICE)
    private readonly billingService: BillingServiceInterface,
  ) {}

  @Roles(UserRole.Admin, UserRole.Staff)
  @Post('invoices')
  createInvoice(@Body() dto: CreateInvoiceDto) {
    return this.billingService.createInvoice(dto);
  }

  @Roles(UserRole.Admin, UserRole.Staff)
  @Get('invoices')
  findAllInvoices(
    @Query() query: PaginationDto,
    @Query('memberUuid') memberUuid?: string,
  ) {
    return this.billingService.findAllInvoices(
      query.page,
      query.limit,
      memberUuid,
    );
  }

  @Roles(UserRole.Admin, UserRole.Staff)
  @Get('invoices/:uuid')
  findInvoice(@Param('uuid') uuid: string) {
    return this.billingService.findInvoiceByUuid(uuid);
  }

  @Roles(UserRole.Admin, UserRole.Staff)
  @Patch('invoices/:uuid/cancel')
  cancelInvoice(@Param('uuid') uuid: string) {
    return this.billingService.cancelInvoice(uuid);
  }

  @Roles(UserRole.Admin, UserRole.Staff)
  @Post('invoices/:uuid/payments')
  registerPayment(@Param('uuid') uuid: string, @Body() dto: CreatePaymentDto) {
    return this.billingService.registerPayment(uuid, dto);
  }

  @Roles(UserRole.Admin, UserRole.Staff)
  @Get('invoices/:uuid/payments')
  findPayments(@Param('uuid') uuid: string) {
    return this.billingService.findPaymentsByInvoice(uuid);
  }
}

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class MembershipCronScheduler implements OnModuleInit {
  private readonly logger = new Logger(MembershipCronScheduler.name);

  constructor(@InjectQueue('membership-cron') private readonly queue: Queue) {}

  async onModuleInit() {
    this.logger.log(
      'Registering BullMQ repeatable job for membership expiration...',
    );

    await this.queue.add(
      'expire-memberships',
      {},
      {
        repeat: {
          pattern: '0 3 * * *',
        },
        jobId: 'expire-memberships-cron-job',
      },
    );
  }
}

import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';

interface ExpiredMembershipRow {
  uuid: string;
  member_uuid: string;
}

@Processor('membership-cron')
export class MembershipCronProcessor extends WorkerHost {
  private readonly logger = new Logger(MembershipCronProcessor.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    if (job.name === 'expire-memberships') {
      this.logger.log('Starting membership expiration cron job via BullMQ...');

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const rawResult: any = await this.dataSource.query(
        `
        UPDATE memberships
        SET status = 'expired', updated_at = CURRENT_TIMESTAMP
        WHERE status = 'active' AND end_date < CURRENT_DATE AND deleted_at IS NULL
        RETURNING uuid, member_uuid
        `,
      );

      const result = rawResult as
        | ExpiredMembershipRow[]
        | [ExpiredMembershipRow[], number];

      let rows: ExpiredMembershipRow[] = [];
      if (Array.isArray(result)) {
        if (result.length === 2 && typeof result[1] === 'number') {
          rows = result[0] as ExpiredMembershipRow[];
        } else {
          rows = result as ExpiredMembershipRow[];
        }
      }

      if (rows.length > 0) {
        this.logger.log(`Expired ${rows.length} memberships. Emitting events.`);

        for (const row of rows) {
          this.eventEmitter.emit('membership.expired', {
            membershipUuid: row.uuid,
            memberUuid: row.member_uuid,
          });
        }
      } else {
        this.logger.log('No memberships to expire.');
      }
    }
  }
}

import { BullRootModuleOptions } from '@nestjs/bullmq';

export function buildBullOptions(): BullRootModuleOptions {
  return {
    connection: {
      host: process.env.REDIS_HOST || 'gym-manager-redis',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      password: process.env.REDIS_PASSWORD,
    },
  };
}

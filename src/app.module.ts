import { Module } from '@nestjs/common';
import { Gateway } from './gateway';
import { RedisSocketIoHealth } from './redis-health';

@Module({
  providers: [Gateway, RedisSocketIoHealth],
})
export class AppModule {}

import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';
import { RedisClientType } from 'redis';

@Injectable()
export class RedisSocketIoHealth {
  private io: Server;
  private pubClient: RedisClientType;
  private subClient: RedisClientType;

  private _testChannel = 'redis-health-test:test';

  init(io: Server, pub: RedisClientType, sub: RedisClientType) {
    this.io = io;
    this.pubClient = pub;
    this.subClient = sub;

    this.listen();
  }

  async start() {
    await this.monitorRedis();
    this.monitorSocketIO();
  }

  private listen() {
    this.subClient.on('connect', () =>
      this.logRedis('subClient connected (TCP open)'),
    );
    this.subClient.on('ready', () =>
      this.logRedis('subClient ready (subscriptions restored)'),
    );
    this.subClient.on('end', () => this.logRedis('subClient connection ended'));
    this.subClient.on('reconnecting', () =>
      this.logRedis('subClient reconnecting...'),
    );
    this.subClient.on('error', (err: unknown) =>
      this.logRedis(`subClient error: ${(err as Error).message}`),
    );
  }

  private logRedis(message: string) {
    console.log(`[RedisHealth] ${new Date().toISOString()} - ${message}`);
  }

  private async monitorRedis() {
    const testMessage = `ping:${process.pid}`;

    // Subscribe to test channel
    // await this.subClient.subscribe(this._testChannel, (message) => {
    //   this.logRedis('✅ subClient received pub/sub test message: ' + message);
    // });

    // Test Redis pub/sub every 60 seconds
    setInterval(() => {
      if (process.env.PORT === '3001') {
        console.log('Start busy');

        const start = Date.now();
        let lastLog = Date.now();
        let elapsed = Date.now() - start;
        while (elapsed < 60000) {
          if (Date.now() - lastLog >= 5000) {
            console.log(`Elapsed time: ${elapsed}`);
            lastLog = Date.now();
          }

          elapsed = Date.now() - start;
        }

        console.log('End busy');
      }

      // const ping = async () => {
      //   try {
      //     await this.pubClient.publish(this._testChannel, testMessage);
      //     this.logRedis('Sent pub/sub test ping');
      //   } catch (err: unknown) {
      //     this.logRedis(
      //       `❌ pub/sub test publish failed: ${(err as Error).message}`,
      //     );
      //   }
      // };
      // void ping();
    }, 5_000);
  }

  private monitorSocketIO() {
    const log = (msg: string) =>
      console.log(`[SocketIOHealth] ${new Date().toISOString()} - ${msg}`);

    setInterval(() => {
      const monitor = async () => {
        try {
          const sockets = await this.io.in(this._testChannel).fetchSockets();
          log(`fetchSockets ok (${sockets.length} sockets)`);
        } catch (err: unknown) {
          log(`⚠️ fetchSockets failed: ${(err as Error).message}`);
        }
      };
      void monitor();
    }, 5_000);
  }
}

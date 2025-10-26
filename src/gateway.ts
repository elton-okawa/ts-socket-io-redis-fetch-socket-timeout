import {
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient, RedisClientType } from 'redis';
import { RedisSocketIoHealth } from './redis-health';

@WebSocketGateway({ cors: { origin: '*' } })
export class Gateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  io: Server;

  private pubClient: RedisClientType;
  private subClient: RedisClientType;

  constructor(private readonly health: RedisSocketIoHealth) {}

  async afterInit() {
    this.io.on('connection', (socket: Socket) => {
      console.log(`Client connected: ${socket.id}`);

      // Join room requested by client
      socket.on('joinRoom', (room: string) => {
        socket.join(room);
        console.log(`Socket ${socket.id} joined room ${room}`);
        socket.to(room).emit('message', `User ${socket.id} joined the room`);
      });

      socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
      });
    });

    this.pubClient = createClient({ url: process.env.REDIS_URL });
    this.subClient = this.pubClient.duplicate();

    this.pubClient.on('error', (err) =>
      console.error('[pubClient error]', (err as Error).message),
    );
    this.subClient.on('error', (err) =>
      console.error('[subClient error]', (err as Error).message),
    );

    this.health.init(this.io, this.pubClient, this.subClient);

    await Promise.all([this.pubClient.connect(), this.subClient.connect()]);
    console.log('✅ Redis clients connected');

    this.io.adapter(createAdapter(this.pubClient, this.subClient));
    await this.health.start();
  }

  handleConnection(socket: Socket) {
    console.log(`⚡ Client connected: ${socket.id}`);
  }

  handleDisconnect(socket: Socket) {
    console.log(`💨 Client disconnected: ${socket.id}`);
  }
}

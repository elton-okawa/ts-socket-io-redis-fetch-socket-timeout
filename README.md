# Testing node-redis fetchSockets timeout

`socket.io` `fetchSockets` was failing due to timeout

## Findings

### How does `fetchSockets` work?

Each Node (server) is responsible to keep track of their client sockets, so whenever a Node wants information about all connected clients via `fetchSockets`, it issues a `redis` command over `pub/sub` and waits a response from **all connected Nodes**, if at least one of them takes more than `5 seconds (default timeout)`, `fetchSockets` throws an error.

### How does `socket.io` knows how many responses it must wait?

Redis `PUBLISH` command returns how many subscribers received the message, so it waits the same number of responses or timeout if at least one of them does not respond in time.

### Result

As result, if at least one Node crashed (keeping its TCP connection with redis opened) or it's busy performing a compute intensive task, it's going to **timeout all fetchSocket** queries regardless of having clients in the same queried room or not.

## About setup

We're going to start two Nestjs servers using `socket.io` and `redis`, both will call `fetchSockets` periodically but server running at `3001` simulates a compute intensive task.

You're going to see a lot of the following message, meaning that `fetchSocket` call failed

```
⚠️ fetchSockets failed: timeout reached while waiting for fetchSockets response
```

### Quick start

Install dependencies and run two server instances:

```
docker run --name redis -p 6379:6379 redis -d

yarn

yarn start:dev
PORT=3001 yarn start:dev
```

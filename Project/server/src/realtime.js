import { Server } from 'socket.io';

// Live updates carry only ids, titles and names. Browsers then ask the API
// for the capsule, so the same visibility rules apply to every reader.
export function createRealtime({ userFromToken }) {
  const io = new Server();

  io.use(async (socket, next) => {
    const user = await userFromToken(socket.handshake.auth.token).catch(() => null);
    if (!user) return next(new Error('This guest no longer exists'));
    socket.join(['everyone', `user:${user.id}`]);
    next();
  });

  return io;
}

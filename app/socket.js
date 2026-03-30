/**
 * Socket.io handlers for call system.
 * Clients join room "user:{user_id}" so we can emit incoming_call to the receiver.
 * Frontend: connect with query user_id, or emit "identify" with { user_id } after connect.
 */
function registerCallHandlers(io) {
  io.on('connection', (socket) => {
    const userId = socket.handshake.query?.user_id;
    if (userId && String(userId).trim()) {
      const room = `user:${String(userId).trim()}`;
      socket.join(room);
      socket.user_id = userId;
    }

    socket.on('identify', (payload) => {
      const uid = payload?.user_id != null ? String(payload.user_id).trim() : null;
      if (uid) {
        const room = `user:${uid}`;
        socket.join(room);
        socket.user_id = uid;
      }
    });

    socket.on('disconnect', () => {});
  });
}

module.exports = { registerCallHandlers };

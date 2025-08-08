import { Server as ServerIO } from 'socket.io';
import { createServer } from 'http';

let io: ServerIO | null = null;

export const initSocketServer = () => {
  if (!io) {
    const httpServer = createServer();
    io = new ServerIO(httpServer, {
      cors: {
        origin: process.env.NEXTAUTH_URL,
        methods: ['GET', 'POST'],
      },
    });

    io.on('connection', (socket) => {
      console.log('User connected:', socket.id);

      // Join project room
      socket.on('join-project', async (data: { projectId: string; user: unknown }) => {
        socket.join(data.projectId);
        socket.to(data.projectId).emit('user-join', data);
        console.log(`User ${data.user.name} joined project ${data.projectId}`);
      });

      // Leave project room
      socket.on('leave-project', (data: { projectId: string; userId: string }) => {
        socket.leave(data.projectId);
        socket.to(data.projectId).emit('user-leave', data);
        console.log(`User ${data.userId} left project ${data.projectId}`);
      });

      // Handle note creation
      socket.on('note-create', async (data: { projectId: string; note: unknown }) => {
        socket.to(data.projectId).emit('note-create', data);
        console.log(`Note created in project ${data.projectId}`);
      });

      // Handle note updates
      socket.on('note-update', async (data: { projectId: string; note: unknown }) => {
        socket.to(data.projectId).emit('note-update', data);
      });

      // Handle note deletion
      socket.on('note-delete', async (data: { projectId: string; noteId: string }) => {
        socket.to(data.projectId).emit('note-delete', data);
      });

      // Handle cursor movement
      socket.on('cursor-move', (data: { projectId: string; userId: string; cursor: { x: number; y: number } }) => {
        socket.to(data.projectId).emit('cursor-move', data);
      });

      socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
      });
    });

    const port = process.env.SOCKET_PORT || 3001;
    httpServer.listen(port, () => {
      console.log(`Socket.IO server running on port ${port}`);
    });
  }

  return io;
};
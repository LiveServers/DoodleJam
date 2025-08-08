/* eslint-disable @typescript-eslint/no-require-imports */
const express = require("express");
const { createServer } = require("http");
const { Server } = require("socket.io");
const next = require("next");

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = express();
  const httpServer = createServer(server);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

    io.on('connection', (socket) => {
      console.log('User connected:', socket.id);

      // Join project room
      socket.on('join-project', async (data) => {
        socket.join(data.projectId);
        socket.to(data.projectId).emit('user-join', data);
        console.log(`User ${data.user.name} joined project ${data.projectId}`);
      });

      // Leave project room
      socket.on('leave-project', (data) => {
        socket.leave(data.projectId);
        socket.to(data.projectId).emit('user-leave', data);
        console.log(`User ${data.userId} left project ${data.projectId}`);
      });

      // Handle note creation
      socket.on('note-create', async (data) => {
        socket.to(data.projectId).emit('note-create', data);
        console.log(`Note created in project ${data.projectId}`);
      });

      // Handle note updates
      socket.on('note-update', async (data) => {
        socket.to(data.projectId).emit('note-update', data);
      });

      // Handle note deletion
      socket.on('note-delete', async (data) => {
        socket.to(data.projectId).emit('note-delete', data);
      });

      // Handle cursor movement
      socket.on('cursor-move', (data) => {
        socket.to(data.projectId).emit('cursor-move', data);
      });

      socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
      });
    });

  server.all("*", (req, res) => {
    return handle(req, res);
  });

  const PORT = process.env.PORT || 3000;
  httpServer.listen(PORT, () => {
    console.log(`🚀 Server ready on http://localhost:${PORT}`);
  });
});

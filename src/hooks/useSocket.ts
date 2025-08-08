import { useEffect, useRef, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { socketService } from '@/lib/socket';
import { SocketEvents, User } from '@/types';

export const useSocket = (projectId: string) => {
  const { data: session } = useSession();
  const socketRef = useRef(socketService.connect());

  useEffect(() => {
    if (!session?.user || !projectId) return;

    const socket = socketRef.current;
    const user: User = {
      id: session.user.id,
      name: session.user.name || 'Anonymous',
      email: session.user.email || undefined,
      image: session.user.image || undefined,
      color: session.user.color,
      cursor: { x: 0, y: 0 },
      isOnline: true,
      lastSeen: Date.now()
    };

    socket.emit('join-project', { projectId, user });

    return () => {
      socket.emit('leave-project', { projectId, userId: session.user.id });
    };
  }, [projectId, session]);

  const emit = useCallback(<K extends keyof SocketEvents>(
    event: K, 
    data: Parameters<SocketEvents[K]>[0]
  ) => {
    socketRef.current.emit(event, data);
  }, []);

  const on = useCallback(<K extends keyof SocketEvents>(
    event: K, 
    callback: SocketEvents[K]
  ) => {
    socketRef.current.on(event, callback);
    return () => socketRef.current.off(event, callback);
  }, []);

  return { emit, on };
};
export interface User {
  id: string;
  name: string;
  email?: string;
  image?: string;
  color: string;
  cursor: { x: number; y: number };
  isOnline: boolean;
  lastSeen: number;
}

export interface Note {
  id: string;
  text: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  color: string;
  author: string;
  createdAt: number;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  notes: Note[];
  collaborators: string[];
  owner: string;
  createdAt: number;
  updatedAt: number;
  isPublic: boolean;
}

export interface SocketEvents {
  'join-project': (projectId: string) => void;
  'leave-project': (projectId: string) => void;
  'note-create': (data: { projectId: string; note: Note }) => void;
  'note-update': (data: { projectId: string; note: Note }) => void;
  'note-delete': (data: { projectId: string; noteId: string }) => void;
  'cursor-move': (data: { projectId: string; userId: string; cursor: { x: number; y: number } }) => void;
  'user-join': (data: { projectId: string; user: User }) => void;
  'user-leave': (data: { projectId: string; userId: string }) => void;
}
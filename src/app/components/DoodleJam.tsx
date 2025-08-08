'use-client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSession, signIn, signOut } from 'next-auth/react';
import { Users, Share2, Settings, Trash2, LogOut, LogIn } from 'lucide-react';
import { useSocket } from '@/hooks/useSocket';
import { useProject } from '@/hooks/useProject';
import { updateProjectNotes } from '@/lib/firestore';
import { Note, User } from '@/types';

const noteColors = [
  '#fef3c7', '#fde68a', '#fed7aa', '#fecaca', 
  '#f3e8ff', '#ddd6fe', '#bfdbfe', '#a7f3d0'
];

interface DoodleJamProps {
  projectId: string;
}

const DoodleJam: React.FC<DoodleJamProps> = ({ projectId }) => {
  const { data: session, status } = useSession();
  const { project, loading, error } = useProject(projectId);
  const { emit, on } = useSocket(projectId);
  
  const [notes, setNotes] = useState<Note[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<User[]>([]);
  const [selectedNote, setSelectedNote] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ isDragging: boolean; noteId: string | null; offset: { x: number; y: number } }>({
    isDragging: false,
    noteId: null,
    offset: { x: 0, y: 0 }
  });

  // Sync notes with project data
  useEffect(() => {
    if (project?.notes) {
      setNotes(project.notes);
    }
  }, [project]);

  // Socket event listeners
  useEffect(() => {
    const unsubscribers = [
      on('note-create', (data) => {
        setNotes(prev => [...prev, data.note]);
      }),
      
      on('note-update', (data) => {
        setNotes(prev => prev.map(note => 
          note.id === data.note.id ? data.note : note
        ));
      }),
      
      on('note-delete', (data) => {
        setNotes(prev => prev.filter(note => note.id !== data.noteId));
      }),
      
      on('user-join', (data) => {
        setOnlineUsers(prev => [...prev.filter(u => u.id !== data.user.id), data.user]);
      }),
      
      on('user-leave', (data) => {
        setOnlineUsers(prev => prev.filter(u => u.id !== data.userId));
      }),
      
      on('cursor-move', (data) => {
        setOnlineUsers(prev => prev.map(user => 
          user.id === data.userId 
            ? { ...user, cursor: data.cursor }
            : user
        ));
      })
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, [on]);

  // Persist notes to Firestore (debounced)
  useEffect(() => {
    if (!project || notes.length === 0) return;
    
    const timeoutId = setTimeout(() => {
      updateProjectNotes(projectId, notes);
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [notes, projectId, project]);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!session?.user || isCreating || dragRef.current.isDragging || !canvasRef.current) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Check if clicked on existing note
    const clickedNote = notes.find(note => 
      x >= note.x && x <= note.x + 200 &&
      y >= note.y && y <= note.y + 100
    );
    
    if (clickedNote) {
      setSelectedNote(clickedNote.id);
      return;
    }
    
    // Create new note
    const newNote: Note = {
      id: `note-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      text: '',
      x: Math.max(0, x - 100),
      y: Math.max(0, y - 50),
      color: noteColors[Math.floor(Math.random() * noteColors.length)],
      author: session.user.id,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    
    setNotes(prev => [...prev, newNote]);
    setSelectedNote(newNote.id);
    emit('note-create', { projectId, note: newNote });
    
    setIsCreating(true);
    setTimeout(() => setIsCreating(false), 100);
  }, [session, isCreating, notes, projectId, emit]);

  const handleNoteChange = useCallback((noteId: string, newText: string) => {
    const updatedNote = notes.find(n => n.id === noteId);
    if (!updatedNote) return;

    const newNote = { ...updatedNote, text: newText, updatedAt: Date.now() };
    setNotes(prev => prev.map(note => note.id === noteId ? newNote : note));
    emit('note-update', { projectId, note: newNote });
  }, [notes, projectId, emit]);

  const deleteNote = useCallback((noteId: string) => {
    setNotes(prev => prev.filter(note => note.id !== noteId));
    setSelectedNote(null);
    emit('note-delete', { projectId, noteId });
  }, [projectId, emit]);

  // Authentication UI
  if (status === 'loading') {
    return <div className="h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!session) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">DoodleJam</h1>
          <p className="text-gray-600 mb-8">Sign in to start collaborating</p>
          <button
            onClick={() => signIn()}
            className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <LogIn className="w-5 h-5" />
            <span>Sign In</span>
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="h-screen flex items-center justify-center">Loading project...</div>;
  }

  if (error) {
    return <div className="h-screen flex items-center justify-center text-red-600">{error}</div>;
  }

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-bold text-gray-900">DoodleJam</h1>
          <div className="text-sm text-gray-500">
            {project?.name || projectId}
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Online users */}
          <div className="flex -space-x-2">
            <div
              className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-xs font-medium text-white"
              style={{ backgroundColor: session.user.color }}
              title={`${session.user.name} (You)`}
            >
              {session.user.name?.charAt(0).toUpperCase()}
            </div>
            {onlineUsers.slice(0, 5).map(user => (
              <div
                key={user.id}
                className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-xs font-medium text-white"
                style={{ backgroundColor: user.color }}
                title={user.name}
              >
                {user.name.charAt(0).toUpperCase()}
              </div>
            ))}
          </div>
          
          <button 
            onClick={() => {
              const url = `${window.location.origin}/project/${projectId}`;
              navigator.clipboard.writeText(url);
            }}
            className="flex items-center space-x-2 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Share2 className="w-4 h-4" />
            <span>Share</span>
          </button>
          
          <button
            onClick={() => signOut()}
            className="p-2 text-gray-600 hover:text-gray-900"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative overflow-hidden">
        <div
          ref={canvasRef}
          className="w-full h-full relative cursor-crosshair"
          onClick={handleCanvasClick}
          style={{ 
            background: 'radial-gradient(circle at 20px 20px, #e5e7eb 1px, transparent 1px)', 
            backgroundSize: '40px 40px' 
          }}
        >
          {/* Notes */}
          {notes.map(note => {
            const isSelected = selectedNote === note.id;
            const isOwner = note.author === session.user.id;
            
            return (
              <div
                key={note.id}
                className={`absolute w-48 min-h-24 p-3 rounded-lg shadow-lg transition-all duration-200 ${
                  isSelected ? 'ring-2 ring-blue-400 shadow-xl' : 'hover:shadow-xl'
                } z-10`}
                style={{
                  left: note.x,
                  top: note.y,
                  backgroundColor: note.color,
                }}
              >
                {/* Note header */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: session.user.color }}
                    />
                    <span className="text-xs text-gray-600 font-medium">
                      {isOwner ? 'You' : 'Collaborator'}
                    </span>
                  </div>
                  
                  {isSelected && isOwner && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNote(note.id);
                      }}
                      className="p-1 text-gray-500 hover:text-red-600 rounded"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                
                {/* Note content */}
                <textarea
                  value={note.text}
                  onChange={(e) => handleNoteChange(note.id, e.target.value)}
                  placeholder="Type your note..."
                  className="w-full bg-transparent border-none outline-none resize-none text-gray-800 text-sm"
                  style={{ minHeight: '60px' }}
                  onFocus={() => setSelectedNote(note.id)}
                  onClick={(e) => e.stopPropagation()}
                  disabled={!isOwner}
                />
              </div>
            );
          })}
          
          {/* User cursors */}
          {onlineUsers.map(user => (
            <div
              key={`cursor-${user.id}`}
              className="absolute pointer-events-none z-50"
              style={{
                left: user.cursor.x,
                top: user.cursor.y,
                transform: 'translate(-2px, -2px)'
              }}
            >
              <div className="flex items-center space-x-2">
                <div
                  className="w-4 h-4 rotate-45 border-2 border-white"
                  style={{ backgroundColor: user.color }}
                />
                <div
                  className="px-2 py-1 rounded text-xs text-white font-medium"
                  style={{ backgroundColor: user.color }}
                >
                  {user.name}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Status bar */}
      <div className="bg-white border-t border-gray-200 px-6 py-2 flex items-center justify-between text-sm text-gray-600">
        <div className="flex items-center space-x-4">
          <span>{notes.length} notes</span>
          <span>•</span>
          <span>{onlineUsers.length + 1} users online</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <Users className="w-4 h-4" />
          <span>Real-time collaboration active</span>
        </div>
      </div>
    </div>
  );
};

export default DoodleJam;
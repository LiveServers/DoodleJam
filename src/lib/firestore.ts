import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  onSnapshot, 
  arrayUnion,
  DocumentReference,
  CollectionReference,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase'
import { Note, Project, User } from '@/types';

export const projectsCollection = collection(db, 'projects') as CollectionReference<Project>;
export const usersCollection = collection(db, 'users') as CollectionReference<User>;

export const getProjectRef = (projectId: string): DocumentReference<Project> => {
  return doc(projectsCollection, projectId);
};

export const subscribeToProject = (
  projectId: string, 
  callback: (project: Project | null) => void
): (() => void) => {
  return onSnapshot(getProjectRef(projectId), (doc) => {
    if (doc.exists()) {
      callback({ id: doc.id, ...doc.data() });
    } else {
      callback(null);
    }
  });
};

export const updateProjectNotes = async (projectId: string, notes: Note[]): Promise<void> => {
  const projectRef = getProjectRef(projectId);
  await updateDoc(projectRef, {
    notes,
    updatedAt: Date.now()
  });
};

export const createProject = async (project: Omit<Project, 'id'>): Promise<string> => {
  const projectRef = doc(projectsCollection);
  await setDoc(projectRef, {
    ...project,
    createdAt: Date.now(),
    updatedAt: Date.now()
  });
  return projectRef.id;
};

export const addCollaborator = async (projectId: string, userId: string): Promise<void> => {
  const projectRef = getProjectRef(projectId);
  await updateDoc(projectRef, {
    collaborators: arrayUnion(userId)
  });
};
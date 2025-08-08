import { useState, useEffect } from 'react';
import { subscribeToProject } from '@/lib/firestore';
import { Project } from '@/types';

export const useProject = (projectId: string) => {
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToProject(projectId, (projectData) => {
      setProject(projectData);
      setLoading(false);
      if (!projectData) {
        setError('Project not found');
      }
    });

    return unsubscribe;
  }, [projectId]);

  return { project, loading, error };
};
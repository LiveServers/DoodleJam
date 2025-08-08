import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createProject } from '@/lib/firestore';

export default async function HomePage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/api/auth/signin');
  }

  const handleCreateProject = async () => {
    'use server';
    
    const session = await getServerSession(authOptions);
    if (!session?.user) return;

    const projectId = await createProject({
      name: `${session.user.name}'s Project`,
      notes: [],
      collaborators: [session.user.id],
      owner: session.user.id,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isPublic: false,
    });

    redirect(`/dashboard/${projectId}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">DoodleJam</h1>
        <p className="text-gray-600 mb-8">Welcome back, {session.user.name}!</p>
        
        <div className="space-y-4">
          <form action={handleCreateProject}>
            <button
              type="submit"
              className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Create New Project
            </button>
          </form>
          
          <div className="text-sm text-gray-500">
            Or join an existing project with a shared link
          </div>
        </div>
      </div>
    </div>
  );
}
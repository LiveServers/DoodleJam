import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import GitHubProvider from 'next-auth/providers/github';
import { FirestoreAdapter } from '@next-auth/firebase-adapter';
import { db } from '@/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';

const generateUserColor = (): string => {
  const colors = ['#ef4444', '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899'];
  return colors[Math.floor(Math.random() * colors.length)];
};

export const authOptions: NextAuthOptions = {
  adapter: FirestoreAdapter(db),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    // GitHubProvider({
    //   clientId: process.env.GITHUB_ID!,
    //   clientSecret: process.env.GITHUB_SECRET!,
    // }),
  ],
  callbacks: {
    session: async ({ session, token }) => {
      if (session.user) {
        session.user.id = token.sub!;
        session.user.color = token.color as string;
      }
      return session;
    },
    jwt: async ({ token, user, account }) => {
      if (user) {
        token.color = user.color || generateUserColor();
      }
      return token;
    },
  },
  events: {
    createUser: async ({ user }) => {
      // Add color to user profile
      if (user.id) {
        const userRef = doc(db, 'users', user.id);
        await updateDoc(userRef, {
          color: generateUserColor(),
          isOnline: false,
          lastSeen: Date.now(),
          cursor: { x: 0, y: 0 }
        });
      }
    },
  },
  pages: {
    signIn: '/auth/signin',
  },
};
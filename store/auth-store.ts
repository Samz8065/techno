import { create } from "zustand";
import axios from "axios";

// Minimal client-side Clerk user shape used by the app. This includes only
// the fields the frontend typically needs. If you need more fields later,
// expand this interface.
export interface ClerkUser {
  id: string;
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  // Clerk sometimes exposes an `imageUrl` or `avatarUrl` depending on SDK
  imageUrl?: string | null;
  // Primary email address (optional)
  primaryEmailAddress?: { emailAddress: string } | null;
  // Fallback: list of email addresses
  emailAddresses?: { emailAddress: string }[];
}

interface BackendUser {
  id: string;
  clerkId: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
}

interface AuthState {
  // Use a minimal client-side Clerk user type to avoid mixing server/client SDK types.
  clerkUser: ClerkUser | null;
  backendUser: BackendUser | null;
  token: string | null;
  loading: boolean;

  setClerkUser: (user: ClerkUser | null) => void;
  setToken: (token: string | null) => void;

  syncUser: (retries?: number) => Promise<void>;
  reset: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  clerkUser: null,
  backendUser: null,
  token: null,
  loading: false,

  setClerkUser: (clerkUser) => set({ clerkUser }),
  setToken: (token) => set({ token }),

  reset: () =>
    set({
      clerkUser: null,
      backendUser: null,
      token: null,
      loading: false,
    }),

  syncUser: async (retries = 3) => {
    const { token } = get();
    if (!token) return;

    try {
      set({ loading: true });

      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      set({ backendUser: res.data.data });
    } catch (err) {
      console.error("Failed to sync backend user:", err);
      
      // Retry if we have retries left
      if (retries > 0) {
        console.log(`Retrying syncUser... (${retries} attempts left)`);
        setTimeout(() => {
          get().syncUser(retries - 1);
        }, 1000);
      }
    } finally {
      // Only set loading to false if we are not retrying or if it was the last attempt
      if (retries === 0) {
        set({ loading: false });
      }
    }
  },
}));

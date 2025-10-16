import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

export function useAuth(redirectTo = null) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let mounted = true;

    // Get initial session
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (mounted) {
        setUser(session?.user ?? null);
        setLoading(false);
        setInitialLoadComplete(true);
        
        // Only redirect on initial load if no user and redirectTo is specified
        if (!session?.user && redirectTo && !initialLoadComplete) {
          router.push(redirectTo);
        }
      }
    };

    getSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!mounted) return;
        
        setUser(session?.user ?? null);
        setLoading(false);

        // Only redirect on actual sign in/out events, not on token refresh or session recovery
        if (event === 'SIGNED_IN' && session?.user && !user) {
          // User just signed in (not a session recovery)
          router.push('/dashboard');
        } else if (event === 'SIGNED_OUT' && user) {
          // User actually signed out (not initial load)
          router.push('/login');
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router, redirectTo, user, initialLoadComplete]);

  return { user, loading };
}

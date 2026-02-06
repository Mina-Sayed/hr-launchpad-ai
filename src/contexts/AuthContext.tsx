import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { Profile, Company, Membership, CreditBalance } from '@/types/database';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  companiesLoading: boolean;
  currentCompany: Company | null;
  currentMembership: Membership | null;
  companies: (Membership & { company: Company })[];
  credits: CreditBalance | null;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  requestPasswordReset: (email: string) => Promise<{ error: Error | null }>;
  updatePassword: (password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  switchCompany: (companyId: string) => void;
  refreshCompanies: () => Promise<void>;
  refreshCredits: (companyId?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [companiesLoading, setCompaniesLoading] = useState(false);
  const [companies, setCompanies] = useState<(Membership & { company: Company })[]>([]);
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const [credits, setCredits] = useState<CreditBalance | null>(null);

  const currentMembership = companies.find(m => m.company_id === currentCompanyId) || null;
  const currentCompany = currentMembership?.company || null;

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    setProfile(data);
  };

  const fetchCompanies = async (userId: string) => {
    setCompaniesLoading(true);
    const { data } = await supabase
      .from('memberships')
      .select('*, company:companies(*)')
      .eq('user_id', userId);
    
    if (data) {
      const memberships = data as unknown as (Membership & { company: Company })[];
      setCompanies(memberships);
      
      // Set current company from localStorage or first company
      const savedCompanyId = localStorage.getItem('currentCompanyId');
      if (savedCompanyId && memberships.some(m => m.company_id === savedCompanyId)) {
        setCurrentCompanyId(savedCompanyId);
      } else if (memberships.length > 0) {
        setCurrentCompanyId(memberships[0].company_id);
      }
    }
    setCompaniesLoading(false);
  };

  const fetchCredits = async (companyId: string) => {
    const { data } = await supabase
      .from('credit_balances')
      .select('*')
      .eq('company_id', companyId)
      .single();
    setCredits(data);
  };

  useEffect(() => {
    // Set up auth state listener first
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          setCompaniesLoading(true);
          // Use setTimeout to avoid potential race conditions
          setTimeout(() => {
            fetchProfile(session.user.id);
            fetchCompanies(session.user.id);
          }, 0);
        } else {
          setProfile(null);
          setCompanies([]);
          setCurrentCompanyId(null);
          setCredits(null);
          setCompaniesLoading(false);
        }
        
        setLoading(false);
      }
    );

    // Then check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setCompaniesLoading(true);
        fetchProfile(session.user.id);
        fetchCompanies(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch credits when company changes
  useEffect(() => {
    if (currentCompanyId) {
      fetchCredits(currentCompanyId);
      localStorage.setItem('currentCompanyId', currentCompanyId);
    }
  }, [currentCompanyId]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: fullName },
      },
    });
    return { error: error as Error | null };
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    return { error: error as Error | null };
  };

  const requestPasswordReset = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error: error as Error | null };
  };

  const updatePassword = async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('currentCompanyId');
  };

  const switchCompany = (companyId: string) => {
    setCurrentCompanyId(companyId);
  };

  const refreshCompanies = async () => {
    if (user) {
      await fetchCompanies(user.id);
    }
  };

  const refreshCredits = async (companyId?: string) => {
    const targetCompanyId = companyId ?? currentCompanyId;
    if (targetCompanyId) {
      await fetchCredits(targetCompanyId);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        companiesLoading,
        currentCompany,
        currentMembership,
        companies,
        credits,
        signIn,
        signUp,
        signInWithGoogle,
        requestPasswordReset,
        updatePassword,
        signOut,
        switchCompany,
        refreshCompanies,
        refreshCredits,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

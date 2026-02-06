import { ErrorInfo } from 'react';
import { supabase } from '@/lib/supabase';

export async function reportClientError(error: Error, info?: ErrorInfo) {
  try {
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user?.id ?? null;
    if (!userId) {
      return;
    }

    await supabase.from('client_error_events').insert({
      user_id: userId,
      message: error.message,
      stack: error.stack ?? null,
      component_stack: info?.componentStack ?? null,
      path: window.location.pathname,
      user_agent: navigator.userAgent,
    });
  } catch (logError) {
    console.error('Failed to report client error', logError);
  }
}

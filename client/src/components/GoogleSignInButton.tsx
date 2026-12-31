import { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { AlertCircle } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';

const ENV_GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

// Lightweight helper so GoogleSignInButton knows whether a Google Client ID is available
export const GoogleConfigContext = createContext<string>(ENV_GOOGLE_CLIENT_ID);
export function useGoogleClientId() {
  return useContext(GoogleConfigContext);
}

export function GoogleSignInButton({
  mode = 'signin',
  redirect = '/dashboard',
}: {
  mode?: 'signin' | 'signup';
  redirect?: string;
}) {
  const { loginWithGoogle } = useAuth();
  const { showToast } = useToast();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const [clientId, setClientId] = useState(ENV_GOOGLE_CLIENT_ID);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (ENV_GOOGLE_CLIENT_ID) return;
    api<{ googleEnabled: boolean; googleClientId: string | null }>('/auth/config')
      .then((res) => {
        if (res.googleEnabled && res.googleClientId) {
          setClientId(res.googleClientId);
        }
      })
      .catch(() => {});
  }, []);

  if (!clientId) {
    return null;
  }

  return (
    <div className="space-y-2.5">
      <div className={`relative flex min-h-[44px] w-full items-center justify-center ${loading ? 'pointer-events-none opacity-60' : ''}`}>
        <GoogleLogin
          onSuccess={async (credentialResponse) => {
            const credential = credentialResponse.credential;
            if (!credential) {
              const msg = 'Google did not return an ID token. Please try again.';
              setAuthError(msg);
              showToast(msg, 'error');
              return;
            }
            setAuthError(null);
            setLoading(true);
            try {
              const user = await loginWithGoogle(credential);
              showToast(`Welcome, ${user.fullName}!`, 'success');
              navigate(user.role === 'ADMIN' && redirect === '/dashboard' ? '/admin' : redirect, { replace: true });
            } catch (err) {
              const msg = (err as Error).message || 'Google authentication failed.';
              setAuthError(msg);
              showToast(msg, 'error');
            } finally {
              setLoading(false);
            }
          }}
          onError={() => {
            const msg = 'Google Sign-In failed or was cancelled. Please verify your origin is authorized and try again.';
            setAuthError(msg);
            showToast(msg, 'error');
          }}
          theme={theme === 'dark' ? 'filled_black' : 'outline'}
          size="large"
          text={mode === 'signup' ? 'signup_with' : 'continue_with'}
          shape="rectangular"
          logo_alignment="left"
          width="360"
          use_fedcm_for_prompt={false}
          ux_mode="popup"
        />
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/70 dark:bg-navy-900/70">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-brand-purple/25 border-t-brand-purple" />
          </div>
        )}
      </div>

      {authError && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{authError}</span>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import {
  signInWithGoogleIdToken,
  signInWithGoogle,
  formatAuthError,
  GOOGLE_OAUTH_CLIENT_ID,
  GoogleSignInOptions,
} from '../services/firebase';
import { UserProfile } from '../types';
import { AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';

interface GoogleSignInButtonProps {
  onSuccess: (user: UserProfile) => void;
  onError?: (errorMessage: string) => void;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
  size?: 'large' | 'medium';
  variant?: 'hero' | 'compact';
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: any) => void;
          renderButton: (parent: HTMLElement, options: any) => void;
          prompt: (momentListener?: any) => void;
          cancel: () => void;
        };
      };
    };
  }
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onSuccess,
  onError,
  text = 'continue_with',
  size = 'large',
  variant = 'hero',
}) => {
  const gsiContainerRef = useRef<HTMLDivElement>(null);
  const [isGsiRendered, setIsGsiRendered] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  // Initialize and mount Google Identity Services official button
  useEffect(() => {
    let checkInterval: any;
    let attempts = 0;

    const setupGsi = () => {
      if (typeof window === 'undefined' || !window.google?.accounts?.id) {
        return false;
      }

      if (!GOOGLE_OAUTH_CLIENT_ID) {
        return false;
      }

      try {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_OAUTH_CLIENT_ID,
          callback: async (response: { credential?: string }) => {
            if (response.credential) {
              setIsLoading(true);
              setUnauthorizedDomain(null);
              try {
                const user = await signInWithGoogleIdToken(response.credential);
                onSuccess(user);
              } catch (err: any) {
                console.error('[Google GIS] Token authentication error:', err);
                const msg = formatAuthError(err);
                if (onError) onError(msg);
              } finally {
                setIsLoading(false);
              }
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        if (gsiContainerRef.current) {
          gsiContainerRef.current.innerHTML = '';
          window.google.accounts.id.renderButton(gsiContainerRef.current, {
            theme: 'outline',
            size: size === 'medium' ? 'medium' : 'large',
            text: text,
            shape: 'rectangular',
            width: variant === 'compact' ? 240 : 340,
            logo_alignment: 'left',
          });
          setIsGsiRendered(true);
          return true;
        }
      } catch (err) {
        console.warn('[Google GIS] Initialization warning:', err);
      }
      return false;
    };

    if (!setupGsi()) {
      checkInterval = setInterval(() => {
        attempts++;
        if (setupGsi() || attempts > 15) {
          clearInterval(checkInterval);
        }
      }, 300);
    }

    return () => {
      if (checkInterval) clearInterval(checkInterval);
    };
  }, [size, text, variant, onSuccess, onError]);

  // Fallback to standard Firebase Google popup/redirect
  const handleFirebaseGoogleLogin = async (options?: GoogleSignInOptions) => {
    setIsLoading(true);
    setUnauthorizedDomain(null);
    try {
      const user = await signInWithGoogle(options);
      if (user) {
        onSuccess(user);
      }
      // If user is null, the browser is redirecting to accounts.google.com
    } catch (err: any) {
      console.error('[Firebase Google Login] Error:', err);
      if (err?.code === 'auth/unauthorized-domain') {
        const currentHost = typeof window !== 'undefined' ? window.location.hostname : 'mrtech2xx9.github.io';
        setUnauthorizedDomain(currentHost);
        const msg = `Domain "${currentHost}" is not authorized in Firebase.`;
        if (onError) onError(msg);
      } else if (err?.code === 'auth/popup-closed-by-user') {
        if (onError) onError('Google sign-in was closed before completion.');
      } else {
        const msg = formatAuthError(err);
        if (onError) onError(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center gap-3">
      {/* Official Google Identity Services Render Container */}
      <div
        ref={gsiContainerRef}
        className={`flex justify-center w-full min-h-[44px] ${
          isGsiRendered ? 'block' : 'hidden'
        }`}
      />

      {/* Primary / Fallback Interactive Button */}
      <button
        type="button"
        onClick={() => handleFirebaseGoogleLogin({ mode: 'auto' })}
        disabled={isLoading}
        className={`w-full relative group overflow-hidden ${
          variant === 'compact' ? 'py-2 px-3 text-xs' : 'py-3 px-5 text-sm sm:text-base'
        } rounded-xl bg-white hover:bg-slate-50 text-slate-900 font-bold flex items-center justify-center gap-3 shadow-md shadow-blue-500/10 hover:shadow-blue-500/20 transition-all duration-200 active:scale-[0.99] border border-slate-200 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed`}
        title="Direct Google Authentication"
      >
        {isLoading ? (
          <div className="w-4 h-4 border-2 border-slate-900 border-t-transparent rounded-full animate-spin shrink-0" />
        ) : (
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
        )}
        <span className="tracking-tight text-slate-900 font-semibold">
          {isLoading ? 'Connecting with Google...' : 'Sign in with Google'}
        </span>
      </button>

      {/* Direct Full-Page Redirect Alternative (ideal for strict popup blockers / mobile) */}
      <div className="text-center">
        <button
          type="button"
          onClick={() => handleFirebaseGoogleLogin({ mode: 'redirect' })}
          disabled={isLoading}
          className="text-xs text-blue-400 hover:text-blue-300 transition-colors inline-flex items-center gap-1.5 py-1 px-2 rounded-lg hover:bg-blue-500/10 cursor-pointer disabled:opacity-50"
          title="Sign in via full page redirect - works on Android Chrome and without popup blockers"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>Popup blocked? Sign in via Direct Redirect</span>
        </button>
      </div>

      {/* Unauthorized Domain Diagnostic Helper */}
      {unauthorizedDomain && (
        <div className="w-full p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs text-left space-y-1.5">
          <div className="font-semibold text-amber-300 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Authorized Domain Required</span>
          </div>
          <p className="text-[11.5px] leading-relaxed text-slate-300">
            To allow Google Sign-In from this deployed domain, add it in Firebase Console:
          </p>
          <div className="p-2 rounded bg-black/60 border border-slate-700/80 font-mono text-[11px] text-cyan-300 break-all select-all">
            {unauthorizedDomain}
          </div>
          <p className="text-[10.5px] text-slate-400">
            Open <strong>Firebase Console &gt; Authentication &gt; Settings &gt; Authorized domains &gt; Add domain</strong>.
          </p>
        </div>
      )}

      <div className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400 font-medium">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
        <span>Official Google OAuth 2.0 Security</span>
      </div>
    </div>
  );
};

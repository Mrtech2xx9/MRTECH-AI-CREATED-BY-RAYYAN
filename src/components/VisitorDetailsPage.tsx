import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  User,
  Mail,
  Phone,
  Calendar,
  GraduationCap,
  Briefcase,
  HelpCircle,
  MessageSquare,
  Check,
  ArrowRight,
  AlertCircle,
  Loader2,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { UserProfile, UserType } from '../types';
import { MrTechLogo } from './MrTechLogo';
import { getApiUrl } from '../utils/apiConfig';

interface VisitorDetailsPageProps {
  onSuccess: (user: UserProfile) => void;
}

const OWNER_GMAIL = 'mrtech2xx9@gmail.com';
const ADMIN_EMAILS = ['rayyankolliyath@gmail.com', 'mrtech2xx9@gmail.com'];

const USER_TYPES: Array<{
  type: UserType;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
}> = [
  {
    type: 'Student',
    label: 'Student',
    description: 'School, College, or Learner',
    icon: GraduationCap,
    accentColor: 'text-cyan-400 border-cyan-500/50 bg-cyan-950/35',
  },
  {
    type: 'Job / Working',
    label: 'Job / Working',
    description: 'Employed or Business',
    icon: Briefcase,
    accentColor: 'text-emerald-400 border-emerald-500/50 bg-emerald-950/35',
  },
  {
    type: 'Other',
    label: 'Other',
    description: 'Personal or Exploring',
    icon: HelpCircle,
    accentColor: 'text-purple-400 border-purple-500/50 bg-purple-950/35',
  },
];

async function dispatchDetailsToGmail(payload: {
  name: string;
  email: string;
  phone: string;
  age: number;
  userType: UserType;
  message: string;
  submittedAt: string;
  pageUrl: string;
  device: string;
}) {
  const tasks: Promise<unknown>[] = [];

  // 1. Backend notification endpoint (works when Node/Express server is running)
  tasks.push(
    fetch(getApiUrl('/api/visitor-details'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4500),
    }).catch(() => null)
  );

  // 2. Direct static email delivery to Gmail via FormSubmit (works on GitHub Pages with no backend)
  tasks.push(
    fetch(`https://formsubmit.co/ajax/${OWNER_GMAIL}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _subject: `MR TECH AI - New User Details: ${payload.name}`,
        _template: 'table',
        _captcha: 'false',
        Name: payload.name,
        Gmail: payload.email,
        Phone: payload.phone,
        Age: String(payload.age),
        Category: payload.userType,
        Message: payload.message || 'No additional message provided',
        Submitted_At: payload.submittedAt,
        Website_URL: payload.pageUrl,
        Device: payload.device,
      }),
      signal: AbortSignal.timeout(4500),
    }).catch(() => null)
  );

  await Promise.allSettled(tasks);
}

export const VisitorDetailsPage: React.FC<VisitorDetailsPageProps> = ({ onSuccess }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [selectedType, setSelectedType] = useState<UserType | null>(null);
  const [message, setMessage] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('ദയവായി നിങ്ങളുടെ പേര് നൽകുക (Please enter your full name).');
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('ദയവായി ശരിയായ Gmail / Email വിലാസം നൽകുക.');
      return;
    }

    const trimmedPhone = phone.trim();
    const digitsOnly = trimmedPhone.replace(/\D/g, '');
    if (!trimmedPhone || digitsOnly.length < 7) {
      setError('ദയവായി ശരിയായ ഫോൺ നമ്പർ നൽകുക (at least 7 digits).');
      return;
    }

    const numAge = parseInt(age, 10);
    if (isNaN(numAge) || numAge < 5 || numAge > 120) {
      setError('ദയവായി ശരിയായ പ്രായം നൽകുക (5 - 120).');
      return;
    }

    if (!selectedType) {
      setError('ദയവായി നിങ്ങളുടെ വിഭാഗം തിരഞ്ഞെടുക്കുക (Student / Job / Other).');
      return;
    }

    setIsSubmitting(true);
    const nowIso = new Date().toISOString();

    try {
      await dispatchDetailsToGmail({
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        age: numAge,
        userType: selectedType,
        message: message.trim(),
        submittedAt: nowIso,
        pageUrl: typeof window !== 'undefined' ? window.location.href : '',
        device: typeof navigator !== 'undefined' ? navigator.userAgent : 'Web Browser',
      });

      const isAdmin = ADMIN_EMAILS.includes(trimmedEmail.toLowerCase());
      const visitorId = `visitor_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const avatarUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(
        trimmedEmail
      )}&backgroundColor=090d16`;

      const profile: UserProfile = {
        id: visitorId,
        uid: visitorId,
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        age: numAge,
        userType: selectedType,
        providerId: 'visitor',
        role: isAdmin ? 'admin' : 'user',
        profileCompleted: true,
        onboarded: true,
        avatar: avatarUrl,
        photoURL: avatarUrl,
        createdAt: nowIso,
        lastLoginAt: nowIso,
      };

      localStorage.setItem('mrtech_user', JSON.stringify(profile));
      onSuccess(profile);
    } catch (err: any) {
      console.error('Failed to submit visitor details:', err);
      setError('വിവരങ്ങൾ അയക്കാൻ കഴിഞ്ഞില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#060911] text-slate-100 flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-x-hidden selection:bg-blue-600/30 selection:text-blue-200">
      {/* Background Cyber Ambient Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-15%] left-[-10%] w-[480px] h-[480px] bg-blue-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-15%] right-[-10%] w-[520px] h-[520px] bg-cyan-500/10 rounded-full blur-[130px]" />
      </div>

      {/* Top Logo Header */}
      <div className="w-full max-w-md flex items-center justify-center mb-5 relative z-10">
        <MrTechLogo size="lg" showSubtitle={true} showCreator={true} />
      </div>

      {/* Main Details Form Card */}
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28 }}
        className="w-full max-w-md bg-[#0B111E]/95 backdrop-blur-xl border border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-blue-950/30 relative z-10"
      >
        {/* Header */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-blue-600/10 border border-blue-500/20 text-blue-400 mb-3 shadow-inner">
            <Sparkles className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Welcome to MR TECH AI
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1.5 leading-relaxed">
            തുടങ്ങുന്നതിന് മുൻപ് നിങ്ങളുടെ വിവരങ്ങൾ താഴെ നൽകുക (ലോഗിൻ ആവശ്യമില്ല).
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/40 text-red-200 text-xs flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Full Name */}
          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-400" />
              <span>Full Name (പേര്) <span className="text-red-400">*</span></span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="നിങ്ങളുടെ പേര്"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B14] border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm text-white placeholder:text-slate-600 outline-none transition-all"
            />
          </div>

          {/* Gmail / Email */}
          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-red-400" />
              <span>Gmail / Email <span className="text-red-400">*</span></span>
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B14] border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm text-white placeholder:text-slate-600 outline-none transition-all"
            />
          </div>

          {/* Phone + Age */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                <span>Phone (ഫോൺ) <span className="text-red-400">*</span></span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B14] border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm text-white placeholder:text-slate-600 outline-none transition-all"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                <span>Age (പ്രായം) <span className="text-red-400">*</span></span>
              </label>
              <input
                type="number"
                required
                min={5}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="21"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B14] border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm text-white placeholder:text-slate-600 outline-none transition-all"
              />
            </div>
          </div>

          {/* User Type */}
          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1.5 block">
              Category (വിഭാഗം) <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {USER_TYPES.map((item) => {
                const Icon = item.icon;
                const isSelected = selectedType === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setSelectedType(item.type)}
                    className={`p-2.5 rounded-xl border text-left flex flex-col justify-between gap-1.5 transition-all cursor-pointer ${
                      isSelected
                        ? `${item.accentColor} ring-1 ring-blue-400/50`
                        : 'bg-[#070B14] border-slate-800 hover:border-slate-700 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <Icon className="w-4 h-4 shrink-0" />
                      <div
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          isSelected
                            ? 'bg-blue-500 border-blue-400 text-white'
                            : 'border-slate-700'
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </div>
                    </div>
                    <div className={`text-[11px] font-bold leading-tight ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                      {item.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Message / Purpose */}
          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
              <span>Message / Purpose (ആവശ്യമുണ്ടെങ്കിൽ എഴുതാം)</span>
            </label>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="നിങ്ങളുടെ സന്ദേശം അല്ലെങ്കിൽ ഉപയോഗ ആവശ്യം..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#070B14] border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm text-white placeholder:text-slate-600 outline-none transition-all resize-none"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition-all cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sending Details...</span>
              </>
            ) : (
              <>
                <span>Continue to MR TECH AI</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-slate-800/70 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Instant Access • Details Sent Directly to Admin</span>
        </div>
      </motion.div>
    </div>
  );
};

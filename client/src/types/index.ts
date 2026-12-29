export interface AccessibilitySettings {
  fontSize?: 'normal' | 'large' | 'xlarge';
  highContrast?: boolean;
  reducedMotion?: boolean;
  dyslexiaFont?: boolean;
}

export interface User {
  id: string;
  email: string;
  username: string;
  fullName: string;
  role: 'USER' | 'ADMIN' | string;
  emailVerified: boolean;
  avatarUrl?: string | null;
  bio?: string | null;
  keyboardLayout: 'QWERTY' | 'DVORAK' | 'COLEMAK' | 'AZERTY';
  theme: 'light' | 'dark';
  typingTheme: string;
  soundEnabled: boolean;
  dailyReminder: boolean;
  reminderTime?: string | null;
  accessibility: AccessibilitySettings;
  xp: number;
  currentLevel: number;
  currentStreak: number;
  longestStreak: number;
  createdAt: string;
}

export interface TimelinePoint {
  second: number;
  wpm: number;
  raw: number;
  errors: number;
}

export interface TypingStats {
  grossWpm: number;
  netWpm: number;
  cpm: number;
  accuracy: number;
  consistency: number;
  correctChars: number;
  incorrectChars: number;
  totalChars: number;
  totalErrors: number;
  mistypedChars?: Record<string, number>;
}

export interface LessonProgress {
  completed: boolean;
  bestWpm: number;
  bestAccuracy: number;
  attempts: number;
}

export interface Lesson {
  id: string;
  slug: string;
  category: string;
  subcategory: string;
  difficulty: string;
  levelNumber: number;
  title: string;
  description: string;
  content: string;
  focusKeys: string;
  targetWpm: number;
  targetAccuracy: number;
  orderIndex: number;
  isActive: boolean;
  progress?: LessonProgress | null;
}

export interface CertTierConfig {
  tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND';
  label: string;
  minWpm: number;
  minAccuracy: number;
  durationSeconds: number;
  color: string;
  description: string;
}

export interface CertificateRecord {
  id: string;
  certificateId: string;
  fullName: string;
  tier: string;
  title: string;
  wpm: number;
  accuracy: number;
  durationSeconds: number;
  issuedAt: string;
  revoked: boolean;
  revokedReason?: string | null;
  revokedAt?: string | null;
}

export interface GameConfig {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  difficulties: string[];
  isActive: boolean;
}

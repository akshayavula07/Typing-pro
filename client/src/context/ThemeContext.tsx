import React, { createContext, useContext, useEffect, useState } from 'react';
import { AccessibilitySettings } from '../types';
import { KeyboardLayoutId } from '../lib/layouts';
import { sound } from '../lib/sound';

interface ThemeContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  typingTheme: string;
  setTypingTheme: (id: string) => void;
  keyboardLayout: KeyboardLayoutId;
  setKeyboardLayout: (layout: KeyboardLayoutId) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  soundVolume: number;
  setSoundVolume: (volume: number) => void;
  accessibility: AccessibilitySettings;
  setAccessibility: (next: AccessibilitySettings) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('tm_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [typingTheme, setTypingThemeState] = useState(() => localStorage.getItem('tm_typing_theme') || 'navy-royal');
  const [keyboardLayout, setKeyboardLayoutState] = useState<KeyboardLayoutId>(
    () => (localStorage.getItem('tm_layout') as KeyboardLayoutId) || 'QWERTY',
  );
  const [soundEnabled, setSoundEnabledState] = useState(() => localStorage.getItem('tm_sound') !== 'false');
  const [soundVolume, setSoundVolumeState] = useState(() => {
    const raw = Number(localStorage.getItem('tm_sound_vol'));
    return Number.isFinite(raw) && raw >= 0 && raw <= 1 ? raw : 0.7;
  });
  const [accessibility, setAccessibilityState] = useState<AccessibilitySettings>(() => {
    try {
      return JSON.parse(localStorage.getItem('tm_a11y') || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('tm_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-typing-theme', typingTheme);
    localStorage.setItem('tm_typing_theme', typingTheme);
  }, [typingTheme]);

  useEffect(() => {
    localStorage.setItem('tm_layout', keyboardLayout);
  }, [keyboardLayout]);

  useEffect(() => {
    sound.setEnabled(soundEnabled);
    localStorage.setItem('tm_sound', String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    sound.setVolume(soundVolume);
    localStorage.setItem('tm_sound_vol', String(soundVolume));
  }, [soundVolume]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('a11y-high-contrast', Boolean(accessibility.highContrast));
    root.classList.toggle('a11y-dyslexia', Boolean(accessibility.dyslexiaFont));
    root.classList.toggle('a11y-reduced-motion', Boolean(accessibility.reducedMotion));
    localStorage.setItem('tm_a11y', JSON.stringify(accessibility));
  }, [accessibility]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme: () => setThemeState((t) => (t === 'dark' ? 'light' : 'dark')),
        setTheme: setThemeState,
        typingTheme,
        setTypingTheme: setTypingThemeState,
        keyboardLayout,
        setKeyboardLayout: setKeyboardLayoutState,
        soundEnabled,
        setSoundEnabled: setSoundEnabledState,
        soundVolume,
        setSoundVolume: setSoundVolumeState,
        accessibility,
        setAccessibility: setAccessibilityState,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

"use client";
import { useEffect } from 'react';

export default function ThemeLoader() {
  useEffect(() => {
    const apply = async () => {
      try {
        const res = await fetch('/api/settings/public', { cache: 'no-store' });
        const data = await res.json();
        const root = document.documentElement;
        const theme = data.theme || {};
        
        if (theme.primaryColor) root.style.setProperty('--primary', theme.primaryColor);
        if (theme.secondaryColor) root.style.setProperty('--secondary', theme.secondaryColor);
        
        // Handle dark mode - remove existing theme classes first
        root.classList.remove('light', 'dark');
        if (theme.darkMode) {
          root.classList.add('dark');
        } else {
          root.classList.add('light');
        }
      } catch (error) {
        console.error('Failed to load theme:', error);
      }
    };
    apply();
  }, []);
  
  return null;
}

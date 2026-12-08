import React, { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { Uniwind, useUniwind } from "uniwind";

type ThemeName = "light" | "dark";

const THEME_STORAGE_KEY = "app-theme";

type AppThemeContextType = {
  currentTheme: string;
  isLight: boolean;
  isDark: boolean;
  setTheme: (theme: ThemeName) => void;
  toggleTheme: () => void;
};

const AppThemeContext = createContext<AppThemeContextType | undefined>(undefined);

function persistTheme(theme: ThemeName) {
  if (Platform.OS === "web") {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
      }
    } catch {
      /* ignore storage errors on web */
    }
    return;
  }
  void SecureStore.setItemAsync(THEME_STORAGE_KEY, theme).catch(() => {});
}

export const AppThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const { theme } = useUniwind();

  useEffect(() => {
    if (Platform.OS === "web") {
      let saved: string | null = null;
      try {
        if (typeof localStorage !== "undefined") {
          saved = localStorage.getItem(THEME_STORAGE_KEY);
        }
      } catch {
        /* ignore storage errors on web */
      }
      Uniwind.setTheme(saved === "light" || saved === "dark" ? saved : "dark");
      return () => {};
    }

    let active = true;
    SecureStore.getItemAsync(THEME_STORAGE_KEY)
      .then((saved) => {
        if (!active) return;
        Uniwind.setTheme(saved === "light" || saved === "dark" ? saved : "dark");
      })
      .catch(() => {
        if (!active) return;
        Uniwind.setTheme("dark");
      });

    return () => {
      active = false;
    };
  }, []);

  const isLight = useMemo(() => theme === "light", [theme]);
  const isDark = useMemo(() => theme === "dark", [theme]);

  const setTheme = useCallback((newTheme: ThemeName) => {
    Uniwind.setTheme(newTheme);
    persistTheme(newTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme: ThemeName = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
  }, [setTheme, theme]);

  const value = useMemo(
    () => ({
      currentTheme: theme,
      isLight,
      isDark,
      setTheme,
      toggleTheme,
    }),
    [theme, isLight, isDark, setTheme, toggleTheme],
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
};

export function useAppTheme() {
  const context = useContext(AppThemeContext);
  if (!context) {
    throw new Error("useAppTheme must be used within AppThemeProvider");
  }
  return context;
}

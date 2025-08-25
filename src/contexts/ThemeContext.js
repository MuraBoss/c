import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme, Appearance } from 'react-native';
import { chatTheme } from '../../theme/chatTheme';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const colorScheme = useColorScheme();
  const [theme, setTheme] = useState({
    ...chatTheme,
    colors: {
      ...chatTheme.colors,
      mode: colorScheme || 'dark',
      isDark: (colorScheme || 'dark') === 'dark',
    },
  });

  // Update theme when system color scheme changes
  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme: newColorScheme }) => {
      setTheme(prev => ({
        ...prev,
        colors: {
          ...prev.colors,
          mode: newColorScheme,
          isDark: newColorScheme === 'dark',
        },
      }));
    });

    return () => subscription.remove();
  }, []);

  const toggleTheme = () => {
    const newMode = theme.colors.mode === 'dark' ? 'light' : 'dark';
    setTheme({
      ...theme,
      colors: {
        ...theme.colors,
        mode: newMode,
        isDark: newMode === 'dark',
      },
    });
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export default ThemeContext;

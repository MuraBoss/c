import { StyleSheet, Platform } from 'react-native';

export const chatTheme = {
  colors: {
    // Primary colors
    primary: '#8a2be2',      // Purple accent
    primaryLight: '#b47cff',
    primaryDark: '#5a00b0',
    
    // Background colors
    background: '#121212',   // Dark background
    surface: '#1e1e1e',      // Slightly lighter surface
    surfaceHighlight: '#2a2a2a',
    
    // Text colors
    text: '#f0f0f0',
    textSecondary: '#a0a0a0',
    textDisabled: '#666666',
    
    // Status colors
    success: '#4caf50',
    warning: '#ff9800',
    error: '#f44336',
    info: '#2196f3',
    
    // Message bubbles
    bubbleOutgoing: '#8a2be2',
    bubbleIncoming: '#2a2a2a',
    bubbleOutgoingText: '#ffffff',
    bubbleIncomingText: '#f0f0f0',
    
    // Reactions
    reactionBackground: 'rgba(138, 43, 226, 0.1)',
    reactionActive: 'rgba(138, 43, 226, 0.2)',
    
    // Links
    link: '#64b5f6',
    linkVisited: '#9c64f6',
    
    // Search
    searchHighlight: 'rgba(138, 43, 226, 0.3)',
    
    // Overlays
    overlay: 'rgba(0, 0, 0, 0.7)',
    backdrop: 'rgba(0, 0, 0, 0.5)',
  },
  
  typography: {
    // Font sizes
    xs: 10,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    xxl: 20,
    
    // Font weights
    regular: '400',
    medium: '500',
    semiBold: '600',
    bold: '700',
    
    // Line heights
    lineHeightTight: 1.2,
    lineHeightNormal: 1.5,
    lineHeightLoose: 1.8,
  },
  
  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    xxxl: 48,
  },
  
  borderRadius: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    circle: 9999,
  },
  
  shadows: {
    sm: {
      ...Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.2,
          shadowRadius: 2,
        },
        android: {
          elevation: 2,
        },
      }),
    },
    md: {
      ...Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 4,
        },
        android: {
          elevation: 4,
        },
      }),
    },
    lg: {
      ...Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 6,
        },
        android: {
          elevation: 8,
        },
      }),
    },
  },
  
  animation: {
    fast: 150,
    normal: 300,
    slow: 500,
  },
};

// Create a StyleSheet with common styles
export const commonStyles = StyleSheet.create({
  // Text styles
  text: {
    color: chatTheme.colors.text,
    fontSize: chatTheme.typography.md,
    lineHeight: chatTheme.typography.md * chatTheme.typography.lineHeightNormal,
  },
  textBold: {
    fontWeight: chatTheme.typography.bold,
  },
  textSecondary: {
    color: chatTheme.colors.textSecondary,
  },
  textDisabled: {
    color: chatTheme.colors.textDisabled,
  },
  textLink: {
    color: chatTheme.colors.link,
    textDecorationLine: 'underline',
  },
  
  // Layout
  container: {
    flex: 1,
    backgroundColor: chatTheme.colors.background,
  },
  contentContainer: {
    padding: chatTheme.spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Buttons
  button: {
    padding: chatTheme.spacing.sm,
    borderRadius: chatTheme.borderRadius.md,
    backgroundColor: chatTheme.colors.primary,
    ...chatTheme.shadows.sm,
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: chatTheme.typography.medium,
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: chatTheme.colors.primary,
  },
  buttonOutlineText: {
    color: chatTheme.colors.primary,
  },
  
  // Inputs
  input: {
    backgroundColor: chatTheme.colors.surface,
    borderRadius: chatTheme.borderRadius.md,
    padding: chatTheme.spacing.sm,
    color: chatTheme.colors.text,
    fontSize: chatTheme.typography.md,
    ...chatTheme.shadows.sm,
  },
  
  // Cards
  card: {
    backgroundColor: chatTheme.colors.surface,
    borderRadius: chatTheme.borderRadius.md,
    padding: chatTheme.spacing.md,
    ...chatTheme.shadows.sm,
  },
  
  // Utility
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: chatTheme.spacing.md,
  },
  
  // Avatar
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: chatTheme.colors.surfaceHighlight,
  },
  
  // Badge
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: chatTheme.colors.error,
    borderRadius: chatTheme.borderRadius.circle,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: chatTheme.typography.xs,
    fontWeight: chatTheme.typography.bold,
  },
});

// Export theme with all utilities
export default {
  ...chatTheme,
  common: commonStyles,
};

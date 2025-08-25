import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Font from 'expo-font';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import PropTypes from 'prop-types';

const Stack = createStackNavigator();

// Import navigation
import AppNavigator from './src/navigation/AppNavigator';

// Import providers
import { AudioPlayerProvider } from './src/contexts/AudioPlayerContext';
import { SecretsProvider } from './src/contexts/SecretsContext';
import { DoppelgangerProvider } from './src/contexts/DoppelgangerContext';
import { MischiefProvider } from './src/contexts/MischiefContext';
import { XPProvider } from './src/contexts/XPContext';
import { UnifiedChiChiProvider, useChiChi } from './src/contexts/UnifiedChiChiContext';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { CallProvider } from './src/contexts/CallContext';
import { GroupCallProvider } from './src/contexts/GroupCallContext';
import { LevelUpProvider } from './src/contexts/LevelUpContext';
import { FavoritesProvider } from './src/contexts/FavoritesContext';
import CallNavigator from './src/navigation/CallNavigator';

// Import services
import { initMoodSystem } from './src/services/ChiChiMoodSystem';
import { initEsportsNotifications } from './src/services/notifications/esportsNotifications';

// Import Firebase config
import './src/config/firebase';

// Import notification handler
import NotificationHandler from './src/components/notifications/NotificationHandler';

/**
 * Loading component that shows a spinner with optional message
 */
const LoadingScreen = ({ message = 'Loading...' }) => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color="#8a2be2" />
    <Text style={styles.loadingText}>{message}</Text>
  </View>
);

LoadingScreen.propTypes = {
  message: PropTypes.string,
};

/**
 * Provider wrapper that waits for ChiChi to be ready
 */
const ChiChiDependentProviders = ({ children }) => {
  const { loading: chiChiLoading, error: chiChiError } = useChiChi();

  if (chiChiLoading) {
    return <LoadingScreen message="Initializing Chi-Chi..." />;
  }

  if (chiChiError) {
    return (
      <SecretsProvider>
        <DoppelgangerProvider>
          <MischiefProvider>
            <ThemeProvider>
              <SecretsProvider>
                <DoppelgangerProvider>
                  <MischiefProvider>
                    <AudioPlayerProvider>
                      <CallProvider>
                        <GroupCallProvider>
                          <LevelUpProvider>
                            <AppNavigator />
                          </LevelUpProvider>
                        </GroupCallProvider>
                      </CallProvider>
                    </AudioPlayerProvider>
                  </MischiefProvider>
                </DoppelgangerProvider>
              </SecretsProvider>
            </ThemeProvider>
          </MischiefProvider>
        </DoppelgangerProvider>
      </SecretsProvider>
    );
  }

  return (
    <AudioPlayerProvider>
      <SecretsProvider>
        <DoppelgangerProvider>
          <MischiefProvider>
            <XPProvider>
              <ThemeProvider>
                <CallProvider>
                  <GroupCallProvider>
                    {children}
                  </GroupCallProvider>
                </CallProvider>
              </ThemeProvider>
            </XPProvider>
          </MischiefProvider>
        </DoppelgangerProvider>
      </SecretsProvider>
    </AudioPlayerProvider>
  );
};

ChiChiDependentProviders.propTypes = {
  children: PropTypes.node.isRequired,
};

const App = () => {
  const [appState, setAppState] = useState({
    fontsLoaded: false,
    systemsInitialized: false,
    error: null,
  });
  const notificationInitRef = useRef(false);

  // Load custom fonts
  useEffect(() => {
    const loadFonts = async () => {
      try {
        await Font.loadAsync({
          'Inter-Bold': require('./assets/fonts/Inter-Bold.ttf'),
          'Inter-Medium': require('./assets/fonts/Inter-Medium.ttf'),
          'Inter-Regular': require('./assets/fonts/Inter-Regular.ttf'),
        });
        setAppState(prev => ({ ...prev, fontsLoaded: true }));
      } catch (error) {
        console.error('Error loading fonts:', error);
        setAppState(prev => ({ ...prev, error }));
      }
    };

    loadFonts();
  }, []);

  // Initialize the mood system and notifications when the app starts
  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Initialize mood system
        await initMoodSystem();
        
        // Initialize esports notifications if not already done
        if (!notificationInitRef.current) {
          await initEsportsNotifications();
          notificationInitRef.current = true;
          console.log('Notification system initialized');
        }
        
        // Mark initialization as complete
        setAppState(prev => ({ ...prev, systemsInitialized: true }));
        
      } catch (error) {
        console.error('Error initializing app:', error);
        setAppState(prev => ({ ...prev, error }));
      }
    };
    
    // Only initialize if fonts are loaded and systems aren't already initialized
    if (appState.fontsLoaded && !appState.systemsInitialized) {
      initializeApp();
    }
  }, [appState.fontsLoaded, appState.systemsInitialized]);

  // Show loading state
  if (!appState.fontsLoaded || !appState.systemsInitialized) {
    return <LoadingScreen />;
  }

  // Show error state
  if (appState.error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>
          Failed to initialize app: {appState.error.message}
        </Text>
      </View>
    );
  }

  return (
    <UnifiedChiChiProvider>
      <FavoritesProvider>
        <ChiChiDependentProviders>
          <NavigationContainer>
            <StatusBar style="light" />
            <NotificationHandler />
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="MainApp" component={AppNavigator} />
              <Stack.Screen 
                name="Calls" 
                component={CallNavigator} 
                options={{
                  animationEnabled: true,
                  presentation: 'modal',
                  gestureEnabled: false
                }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </ChiChiDependentProviders>
      </FavoritesProvider>
    </UnifiedChiChiProvider>
  );
};

export default App;

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f0c29',
    padding: 20,
  },
  loadingText: {
    color: '#fff',
    fontSize: 18,
    fontFamily: 'Inter-Medium',
    marginTop: 20,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a0f3a',
    padding: 20,
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 24,
  },
});

// Add prop types for the root component
App.propTypes = {
  // Add any props if needed
};

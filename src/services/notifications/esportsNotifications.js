import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { checkForNewLiveMatches, getLiveMatches } from '../esports/pandascore';
import { cacheLiveMatches } from '../esports/firebaseService';
import { ESPortsGames } from '../esports/types';

// Constants
const NOTIFICATION_PREFS_KEY = 'esports_notification_prefs';
const DEFAULT_PREFS = {
  enabled: true,
  liveMatches: true,
  upcomingMatches: true,
  matchReminders: true,
  newsUpdates: true,
  sound: true,
  vibration: true,
  lastChecked: null,
};

// Task and channel IDs
const LIVE_MATCHES_TASK = 'LIVE_MATCHES_TASK';
const NOTIFICATION_CHANNEL_ID = 'esports-live-matches';

// Notification categories
const NOTIFICATION_CATEGORIES = {
  LIVE_MATCH: 'LIVE_MATCH',
  MATCH_REMINDER: 'MATCH_REMINDER',
  NEWS_UPDATE: 'NEWS_UPDATE',
  HIGHLIGHT: 'HIGHLIGHT',
};

// Configure notification handler for when user taps on a notification
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    // Get notification preferences
    const prefs = await getNotificationPreferences();
    
    // Check if notifications are enabled
    if (!prefs.enabled) {
      return {
        shouldShowAlert: false,
        shouldPlaySound: false,
        shouldSetBadge: false,
      };
    }

    // Check if this notification type is enabled
    const notificationType = notification.request.content.data?.type;
    if (notificationType) {
      const typeEnabled = prefs[`${notificationType.toLowerCase()}s`];
      if (typeEnabled === false) {
        return {
          shouldShowAlert: false,
          shouldPlaySound: false,
          shouldSetBadge: false,
        };
      }
    }

    return {
      shouldShowAlert: true,
      shouldPlaySound: prefs.sound !== false, // Default to true if not set
      shouldSetBadge: false,
    };
  },
});

// Initialize the notification channel (Android)
const setupNotificationChannel = async () => {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
      name: 'Live Matches',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#8a2be2',
      enableLights: true,
      enableVibrate: true,
    });
  }
};

// Register the background task
const registerBackgroundTask = async () => {
  try {
    await BackgroundFetch.registerTaskAsync(LIVE_MATCHES_TASK, {
      minimumInterval: 15 * 60, // 15 minutes in seconds
      stopOnTerminate: false,
      startOnBoot: true,
    });
    console.log('Background task registered');
  } catch (error) {
    console.error('Error registering background task:', error);
  }
};

// Define the background task
TaskManager.defineTask(LIVE_MATCHES_TASK, async () => {
  try {
    await checkForLiveMatchUpdates();
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (error) {
    console.error('Background task error:', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

// Check for new live matches and send notifications
const checkForLiveMatchUpdates = async () => {
  try {
    console.log('Checking for live match updates...');
    
    // Check if we should check for updates
    const prefs = await getNotificationPreferences();
    if (!prefs.liveMatches) {
      console.log('Live match notifications are disabled');
      return false;
    }
    
    // Get new live matches
    const newMatches = await checkForNewLiveMatches();
    
    if (!newMatches || newMatches.length === 0) {
      console.log('No new live matches found');
      return false;
    }
    
    console.log(`Found ${newMatches.length} new live matches`);
    
    // Send notifications for new matches
    let notificationsSent = 0;
    for (const match of newMatches) {
      try {
        await sendLiveMatchNotification(match);
        notificationsSent++;
      } catch (error) {
        console.error(`Error sending notification for match ${match.id}:`, error);
      }
    }
    
    console.log(`Sent ${notificationsSent} notifications for new matches`);
    
    // Update last checked time
    await updateNotificationPreferences({
      lastChecked: new Date().toISOString(),
    });
    
    return notificationsSent > 0;
  } catch (error) {
    console.error('Error in checkForLiveMatchUpdates:', error);
    return false;
  }
};

// Send a notification for a live match
const sendLiveMatchNotification = async (match) => {
  try {
    const { metadata } = match;
    const team1 = metadata?.opponents?.[0]?.name || 'Team 1';
    const team2 = metadata?.opponents?.[1]?.name || 'Team 2';
    const leagueName = metadata?.league?.name || 'Esports';
    
    const title = '🔥 Live Match Started!';
    const body = `${team1} vs ${team2} in ${leagueName}`;
    
    // Get notification preferences
    const prefs = await getNotificationPreferences();
    
    // Prepare notification content
    const notificationContent = {
      title,
      body,
      data: { 
        type: 'LIVE_MATCH',
        screen: 'NebulaZoe',
        params: { 
          highlightMatchId: match.id,
          timestamp: new Date().toISOString(),
        },
      },
      sound: prefs.sound ? 'default' : null,
      _displayInForeground: true,
    };
    
    // Add priority and vibration for Android
    if (Platform.OS === 'android') {
      notificationContent.android = {
        channelId: NOTIFICATION_CHANNEL_ID,
        priority: Notifications.AndroidNotificationPriority.HIGH,
        vibrate: prefs.vibration ? [0, 250, 250, 250] : [0],
      };
    }
    
    // Schedule the notification
    await Notifications.scheduleNotificationAsync({
      content: notificationContent,
      trigger: null, // Send immediately
    });
    
    // Add haptic feedback if app is in foreground
    if (prefs.vibration) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    
    console.log(`Sent notification for live match: ${team1} vs ${team2}`);
    return true;
  } catch (error) {
    console.error('Error in sendLiveMatchNotification:', error);
    throw error;
  }
};

// Request notification permissions
const requestPermissions = async () => {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  if (finalStatus !== 'granted') {
    console.log('Permission to receive notifications was denied');
    return false;
  }
  
  return true;
};

// Initialize the notification service
export const initEsportsNotifications = async () => {
  try {
    // Check if notifications are enabled in preferences
    const prefs = await getNotificationPreferences();
    if (!prefs.enabled) {
      console.log('Notifications are disabled in preferences');
      return false;
    }

    // Request permissions
    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      console.log('Notification permission not granted');
      return false;
    }
    
    // Set up notification channel (Android)
    await setupNotificationChannel();
    
    // Register background task
    await registerBackgroundTask();
    
    // Initial check for live matches
    await checkForLiveMatchUpdates();
    
    // Set up a timer to check for updates every 5 minutes when app is in foreground
    const intervalId = setInterval(() => {
      checkForLiveMatchUpdates().catch(error => {
        console.error('Error in live match update check:', error);
      });
    }, 5 * 60 * 1000);
    
    // Return cleanup function
    return () => {
      clearInterval(intervalId);
      // Note: We don't unregister the background task here as it should keep running
    };
  } catch (error) {
    console.error('Error initializing esports notifications:', error);
    return false;
  }
};

// Test function to verify notifications are working
export const testNotification = async () => {
  try {
    const matches = await getLiveMatches();
    if (matches.length > 0) {
      return await sendLiveMatchNotification(matches[0]);
    }
    
    // If no live matches, send a test notification
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Test Notification',
        body: 'This is a test notification from Nebula Zoe',
        data: { type: 'TEST' },
        sound: true,
      },
      trigger: null,
    });
  } catch (error) {
    console.error('Error sending test notification:', error);
    throw error;
  }
};

export {
  initEsportsNotifications,
  checkForLiveMatchUpdates,
  sendLiveMatchNotification,
  getNotificationPreferences,
  updateNotificationPreferences,
  testNotification,
  NOTIFICATION_CATEGORIES,
  LIVE_MATCHES_TASK,
  NOTIFICATION_CHANNEL_ID,
};

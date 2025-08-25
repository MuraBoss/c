import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

class CallNotificationService {
  constructor() {
    this.notificationListener = null;
    this.responseListener = null;
    this.callHandlers = new Map();
    this.isInitialized = false;
  }

  // Initialize the notification service
  async initialize() {
    if (this.isInitialized) return;

    // Request permissions
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      console.warn('Failed to get push token for push notification!');
      return;
    }

    // Configure notification handler
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    // Listen for notification responses
    this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      const { callId, action } = response.notification.request.content.data;
      const handler = this.callHandlers.get(callId);
      
      if (handler) {
        handler(action);
        this.callHandlers.delete(callId);
      }
    });

    this.isInitialized = true;
  }

  // Show an incoming call notification
  async showIncomingCall(callId, callerName, callback) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    // Store the callback for handling the user's response
    this.callHandlers.set(callId, callback);

    // Schedule the notification
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Incoming Call',
        body: `${callerName} is calling...`,
        data: { callId, action: 'show' },
        sound: 'ringtone.wav',
        priority: 'high',
        vibrate: [0, 250, 250, 250],
        autoDismiss: false,
        sticky: true,
      },
      trigger: null, // Show immediately
    });

    // Add action buttons
    await this.addCallActions(callId);
  }

  // Add action buttons to the notification
  async addCallActions(callId) {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('calls', {
        name: 'Incoming Calls',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Incoming Call',
          body: 'Swipe down to answer or decline',
          data: { callId },
          sound: 'ringtone.wav',
          priority: 'high',
          autoDismiss: false,
          sticky: true,
          categoryIdentifier: 'CALL_INVITATION',
        },
        trigger: null,
      });
    }
  }

  // Dismiss the call notification
  async dismissCallNotification(callId) {
    await Notifications.dismissAllNotificationsAsync();
    this.callHandlers.delete(callId);
  }

  // Clean up listeners
  cleanup() {
    if (this.notificationListener) {
      Notifications.removeNotificationSubscription(this.notificationListener);
    }
    if (this.responseListener) {
      Notifications.removeNotificationSubscription(this.responseListener);
    }
    this.callHandlers.clear();
    this.isInitialized = false;
  }
}

export default new CallNotificationService();

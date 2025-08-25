import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Function to send a test notification
const sendTestNotification = async () => {
  try {
    // Request permissions if not already granted
    const { status } = await Notifications.requestPermissionsAsync();
    
    if (status !== 'granted') {
      console.log('Notification permission not granted');
      return;
    }

    // Send a test notification
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Test Notification',
        body: 'This is a test notification from ChiMMi!',
        data: { test: 'test-data' },
      },
      trigger: null, // Send immediately
    });

    // Provide haptic feedback
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    console.log('Test notification sent successfully!');
  } catch (error) {
    console.error('Error sending test notification:', error);
  }
};

// Run the test
sendTestNotification();

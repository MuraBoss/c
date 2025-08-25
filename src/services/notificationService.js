import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { scheduleNotificationAsync, cancelScheduledNotificationAsync } from 'expo-notifications';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Register for push notifications
export const registerForPushNotifications = async () => {
  if (!Device.isDevice) return null;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Failed to get push token for push notification!');
    return null;
  }

  const token = (await Notifications.getExpoPushTokenAsync()).data;
  
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FFA500',
    });
  }

  return token;
};

// Schedule a daily notification for new quests
export const scheduleDailyQuestNotification = async (hour = 9) => {
  try {
    // Cancel any existing daily quest notifications
    await cancelScheduledNotificationAsync('daily-quest-reminder');
    
    // Schedule new notification
    await scheduleNotificationAsync({
      identifier: 'daily-quest-reminder',
      content: {
        title: '🌞 New Daily Quests Available!',
        body: 'Your daily quests have been refreshed. Complete them to earn rewards!',
        data: { type: 'daily-quests' },
      },
      trigger: {
        hour,
        minute: 0,
        repeats: true,
      },
    });
  } catch (error) {
    console.error('Error scheduling daily notification:', error);
  }
};

// Schedule a weekly notification for new quests
export const scheduleWeeklyQuestNotification = async (day = 1, hour = 9) => {
  try {
    // Cancel any existing weekly quest notifications
    await cancelScheduledNotificationAsync('weekly-quest-reminder');
    
    // Schedule new notification
    await scheduleNotificationAsync({
      identifier: 'weekly-quest-reminder',
      content: {
        title: '📅 New Weekly Quests Available!',
        body: 'Check out your new weekly quests and earn amazing rewards!',
        data: { type: 'weekly-quests' },
      },
      trigger: {
        weekday: day, // 1 = Monday, 7 = Sunday
        hour,
        minute: 0,
        repeats: true,
      },
    });
  } catch (error) {
    console.error('Error scheduling weekly notification:', error);
  }
};

// Show a local notification
export const showLocalNotification = async (title, body, data = {}) => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: 'notification.wav',
    },
    trigger: null, // Show immediately
  });
};

// Show quest completed notification
export const showQuestCompletedNotification = async (quest) => {
  await showLocalNotification(
    '🎉 Quest Completed!',
    `You've completed "${quest.title}" and earned ${quest.rewards.xp} XP and ${quest.rewards.gems} gems!`,
    { 
      type: 'quest-completed',
      questId: quest.id,
      rewards: quest.rewards
    }
  );
};

// Show new quests available notification
export const showNewQuestsNotification = (isWeekly = false) => {
  const type = isWeekly ? 'weekly' : 'daily';
  return showLocalNotification(
    `🆕 New ${type.charAt(0).toUpperCase() + type.slice(1)} Quests!`,
    `Your ${type} quests have been refreshed. Complete them to earn rewards!`,
    { type: `new-${type}-quests` }
  );
};

// Handle notification response
export const handleNotificationResponse = (response, navigation) => {
  const { data } = response.notification.request.content;
  
  if (!data) return;
  
  // Navigate based on notification type
  switch (data.type) {
    case 'daily-quests':
    case 'weekly-quests':
    case 'new-daily-quests':
    case 'new-weekly-quests':
      navigation.navigate('Quests');
      break;
    case 'quest-completed':
      navigation.navigate('Quests');
      // Could also show a modal with rewards here
      break;
    default:
      break;
  }
};

// Initialize notifications
export const initializeNotifications = async (navigation) => {
  try {
    // Request permissions
    await registerForPushNotifications();
    
    // Schedule recurring notifications
    await scheduleDailyQuestNotification(9); // 9 AM
    await scheduleWeeklyQuestNotification(1, 9); // Monday 9 AM
    
    // Set up notification response handler
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => handleNotificationResponse(response, navigation)
    );
    
    return subscription;
  } catch (error) {
    console.error('Error initializing notifications:', error);
  }
};

export default {
  registerForPushNotifications,
  scheduleDailyQuestNotification,
  scheduleWeeklyQuestNotification,
  showLocalNotification,
  showQuestCompletedNotification,
  showNewQuestsNotification,
  handleNotificationResponse,
  initializeNotifications,
};

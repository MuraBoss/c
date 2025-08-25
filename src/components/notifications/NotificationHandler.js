import React, { useEffect, useRef } from 'react';
import { useNavigation } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';

// Handle notification taps when the app is in the background or quit
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const NotificationHandler = () => {
  const navigation = useNavigation();
  const notificationListener = useRef();
  const responseListener = useRef();

  useEffect(() => {
    // This listener is called when a notification is received while the app is in the foreground
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      // You can handle the notification here if needed
      console.log('Notification received:', notification);
    });

    // This listener is called when a user taps on a notification
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      const { data } = response.notification.request.content;
      
      // Navigate based on the notification data
      if (data?.screen) {
        const { screen, params } = data;
        
        // Reset the navigation stack and navigate to the target screen
        navigation.reset({
          index: 0,
          routes: [
            { name: 'MainTabs' }, // Assuming MainTabs is your main navigator
            { name: screen, params },
          ],
        });
      }
    });

    // Get any initial notification that launched the app
    const getInitialNotification = async () => {
      const notification = await Notifications.getLastNotificationResponseAsync();
      if (notification) {
        const { data } = notification.notification.request.content;
        if (data?.screen) {
          const { screen, params } = data;
          navigation.navigate(screen, params);
        }
      }
    };
    
    getInitialNotification();

    // Clean up listeners on unmount
    return () => {
      Notifications.removeNotificationSubscription(notificationListener.current);
      Notifications.removeNotificationSubscription(responseListener.current);
    };
  }, [navigation]);

  return null; // This component doesn't render anything
};

export default NotificationHandler;

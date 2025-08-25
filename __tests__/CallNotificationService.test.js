import CallNotificationService from '../src/services/CallNotificationService';
import * as Notifications from 'expo-notifications';

describe('CallNotificationService', () => {
  let notificationService;
  
  beforeEach(() => {
    // Reset the singleton instance
    notificationService = new CallNotificationService();
    
    // Mock Notifications module
    Notifications.getPermissionsAsync = jest.fn(() => Promise.resolve({ status: 'granted' }));
    Notifications.requestPermissionsAsync = jest.fn(() => Promise.resolve({ status: 'granted' }));
    Notifications.scheduleNotificationAsync = jest.fn(() => Promise.resolve('test-id'));
    Notifications.setNotificationChannelAsync = jest.fn(() => Promise.resolve());
    Notifications.dismissAllNotificationsAsync = jest.fn(() => Promise.resolve());
    
    // Mock add/remove notification listeners
    Notifications.addNotificationResponseReceivedListener = jest.fn();
    Notifications.removeNotificationSubscription = jest.fn();
  });
  
  afterEach(() => {
    jest.clearAllMocks();
    notificationService.cleanup();
  });
  
  describe('initialize', () => {
    it('should initialize the notification service', async () => {
      await notificationService.initialize();
      
      expect(Notifications.getPermissionsAsync).toHaveBeenCalled();
      expect(Notifications.addNotificationResponseReceivedListener).toHaveBeenCalled();
      expect(notificationService.isInitialized).toBe(true);
    });
    
    it('should handle permission denied', async () => {
      Notifications.getPermissionsAsync = jest.fn(() => Promise.resolve({ status: 'denied' }));
      
      await notificationService.initialize();
      
      expect(Notifications.getPermissionsAsync).toHaveBeenCalled();
      expect(notificationService.isInitialized).toBe(false);
    });
  });
  
  describe('showIncomingCall', () => {
    it('should show incoming call notification', async () => {
      const callback = jest.fn();
      
      await notificationService.initialize();
      await notificationService.showIncomingCall('call-123', 'Test User', callback);
      
      expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
        content: expect.objectContaining({
          title: 'Incoming Call',
          body: 'Test User is calling...',
          data: { callId: 'call-123', action: 'show' },
          sound: 'ringtone.wav',
          priority: 'high',
          vibrate: [0, 250, 250, 250],
          autoDismiss: false,
          sticky: true,
        }),
        trigger: null,
      });
      
      // Verify callback was stored
      expect(notificationService.callHandlers.has('call-123')).toBe(true);
    });
  });
  
  describe('dismissCallNotification', () => {
    it('should dismiss call notification', async () => {
      await notificationService.initialize();
      await notificationService.dismissCallNotification('call-123');
      
      expect(Notifications.dismissAllNotificationsAsync).toHaveBeenCalled();
      expect(notificationService.callHandlers.has('call-123')).toBe(false);
    });
  });
  
  describe('cleanup', () => {
    it('should clean up all listeners', () => {
      // Setup mock listener
      const mockListener = { remove: jest.fn() };
      notificationService.notificationListener = mockListener;
      notificationService.responseListener = mockListener;
      
      notificationService.cleanup();
      
      expect(Notifications.removeNotificationSubscription).toHaveBeenCalledTimes(2);
      expect(notificationService.isInitialized).toBe(false);
      expect(notificationService.callHandlers.size).toBe(0);
    });
  });
});

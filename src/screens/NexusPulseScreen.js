import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { subscribeToUserNotifications, markNotificationAsRead, getUserXPLogs } from '../services/firebaseService';

const NexusPulseScreen = () => {
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all'); // all, gifts, xp, followers, pods
  const unsubscribeRef = useRef(null);
  const userId = 'user123'; // Mock user ID

  const filterOptions = [
    { key: 'all', label: 'All', icon: '📱', color: '#DA1F62' },
    { key: 'gifts', label: 'Gifts', icon: '🎁', color: '#FF6B6B' },
    { key: 'xp', label: 'XP', icon: '⭐', color: '#4ECDC4' },
    { key: 'followers', label: 'Follows', icon: '👥', color: '#45B7D1' },
    { key: 'pods', label: 'Pods', icon: '🎧', color: '#96CEB4' }
  ];

  useEffect(() => {
    setupRealtimeListener();
    loadMockNotifications();

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

  const setupRealtimeListener = () => {
    setIsLoading(true);
    unsubscribeRef.current = subscribeToUserNotifications(userId, (newNotifications) => {
      setNotifications(newNotifications);
      setIsLoading(false);
    });
  };

  const loadMockNotifications = () => {
    // Mock notifications for demo purposes
    const mockNotifications = [
      {
        id: '1',
        type: 'gift_received',
        title: 'Gift Received!',
        message: 'Alex sent you a Rainbow 🌈',
        data: { giftName: 'Rainbow', giftEmoji: '🌈', senderName: 'Alex', gemValue: 50 },
        timestamp: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
        read: false
      },
      {
        id: '2',
        type: 'xp_earned',
        title: 'XP Earned!',
        message: 'You earned 25 XP for completing daily login',
        data: { xpAmount: 25, reason: 'Daily Login', source: 'system' },
        timestamp: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
        read: false
      },
      {
        id: '3',
        type: 'new_follower',
        title: 'New Follower!',
        message: 'Jordan started following you',
        data: { followerName: 'Jordan', followerAvatar: '🎭', followerLevel: 12 },
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        read: true
      },
      {
        id: '4',
        type: 'pod_invite',
        title: 'Pod Invite!',
        message: 'You were invited to "Chill Vibes" pod',
        data: { podName: 'Chill Vibes', inviterName: 'Sam', podCategory: 'Music' },
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
        read: false
      },
      {
        id: '5',
        type: 'gift_received',
        title: 'Gift Received!',
        message: 'Taylor sent you a Star ⭐',
        data: { giftName: 'Star', giftEmoji: '⭐', senderName: 'Taylor', gemValue: 10 },
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
        read: true
      },
      {
        id: '6',
        type: 'xp_earned',
        title: 'XP Earned!',
        message: 'You earned 50 XP for sending your first message',
        data: { xpAmount: 50, reason: 'First Message', source: 'achievement' },
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        read: true
      }
    ];

    // If no real notifications, use mock data
    setTimeout(() => {
      if (notifications.length === 0) {
        setNotifications(mockNotifications);
        setIsLoading(false);
      }
    }, 1000);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // Simulate refresh delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      loadMockNotifications();
    } catch (error) {
      console.error('Error refreshing notifications:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleNotificationPress = async (notification) => {
    if (!notification.read) {
      try {
        await markNotificationAsRead(userId, notification.id);
        // Update local state
        setNotifications(prev => 
          prev.map(n => n.id === notification.id ? { ...n, read: true } : n)
        );
      } catch (error) {
        console.error('Error marking notification as read:', error);
      }
    }

    // Handle different notification types
    switch (notification.type) {
      case 'gift_received':
        Alert.alert(
          'Gift Details',
          `${notification.data.senderName} sent you a ${notification.data.giftName} ${notification.data.giftEmoji} worth ${notification.data.gemValue} gems!`
        );
        break;
      case 'xp_earned':
        Alert.alert(
          'XP Details',
          `You earned ${notification.data.xpAmount} XP for: ${notification.data.reason}`
        );
        break;
      case 'new_follower':
        Alert.alert(
          'New Follower',
          `${notification.data.followerName} (Level ${notification.data.followerLevel}) is now following you!`
        );
        break;
      case 'pod_invite':
        Alert.alert(
          'Pod Invite',
          `${notification.data.inviterName} invited you to join "${notification.data.podName}" in the ${notification.data.podCategory} category.`,
          [
            { text: 'Decline', style: 'cancel' },
            { text: 'Accept', onPress: () => Alert.alert('Joined!', 'You joined the pod!') }
          ]
        );
        break;
    }
  };

  const getFilteredNotifications = () => {
    if (filter === 'all') return notifications;
    
    const typeMap = {
      gifts: 'gift_received',
      xp: 'xp_earned',
      followers: 'new_follower',
      pods: 'pod_invite'
    };
    
    return notifications.filter(n => n.type === typeMap[filter]);
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';
    
    let date;
    if (timestamp.toDate) {
      date = timestamp.toDate();
    } else if (timestamp instanceof Date) {
      date = timestamp;
    } else {
      date = new Date(timestamp);
    }
    
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    if (days < 7) return `${days}d`;
    return date.toLocaleDateString();
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'gift_received': return '🎁';
      case 'xp_earned': return '⭐';
      case 'new_follower': return '👥';
      case 'pod_invite': return '🎧';
      default: return '📱';
    }
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case 'gift_received': return '#FF6B6B';
      case 'xp_earned': return '#4ECDC4';
      case 'new_follower': return '#45B7D1';
      case 'pod_invite': return '#96CEB4';
      default: return '#DA1F62';
    }
  };

  const NotificationCard = ({ notification }) => {
    const isUnread = !notification.read;
    const iconColor = getNotificationColor(notification.type);
    
    return (
      <TouchableOpacity
        style={[styles.notificationCard, isUnread && styles.unreadCard]}
        onPress={() => handleNotificationPress(notification)}
        activeOpacity={0.7}
      >
        <LinearGradient
          colors={isUnread ? 
            ['rgba(218, 31, 98, 0.1)', 'rgba(138, 43, 226, 0.1)'] : 
            ['rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.02)']
          }
          style={styles.cardGradient}
        >
          <View style={styles.cardContent}>
            <View style={[styles.iconContainer, { backgroundColor: `${iconColor}20` }]}>
              <Text style={styles.iconText}>{getNotificationIcon(notification.type)}</Text>
            </View>
            
            <View style={styles.textContent}>
              <View style={styles.headerRow}>
                <Text style={[styles.title, isUnread && styles.unreadTitle]}>
                  {notification.title}
                </Text>
                <Text style={styles.timestamp}>
                  {formatTimestamp(notification.timestamp)}
                </Text>
              </View>
              
              <Text style={styles.message} numberOfLines={2}>
                {notification.message}
              </Text>
              
              {notification.type === 'gift_received' && (
                <View style={styles.giftDetails}>
                  <Text style={styles.giftText}>
                    {notification.data.giftEmoji} {notification.data.gemValue} gems
                  </Text>
                </View>
              )}
              
              {notification.type === 'xp_earned' && (
                <View style={styles.xpDetails}>
                  <Text style={styles.xpText}>
                    +{notification.data.xpAmount} XP
                  </Text>
                </View>
              )}
            </View>
            
            {isUnread && <View style={styles.unreadDot} />}
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  const FilterButton = ({ option, isActive, onPress }) => (
    <TouchableOpacity
      style={[styles.filterButton, isActive && styles.activeFilterButton]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <LinearGradient
        colors={isActive ? 
          ['#DA1F62', '#8A2BE2'] : 
          ['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.05)']
        }
        style={styles.filterGradient}
      >
        <Text style={styles.filterIcon}>{option.icon}</Text>
        <Text style={[styles.filterText, isActive && styles.activeFilterText]}>
          {option.label}
        </Text>
      </LinearGradient>
    </TouchableOpacity>
  );

  const filteredNotifications = getFilteredNotifications();
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle}>⚡ Nexus Pulse</Text>
            <Text style={styles.headerSubtitle}>
              {unreadCount > 0 ? `${unreadCount} new notifications` : 'All caught up!'}
            </Text>
          </View>
          <TouchableOpacity style={styles.settingsButton}>
            <Ionicons name="settings-outline" size={24} color="#DA1F62" />
          </TouchableOpacity>
        </View>

        {/* Filter Tabs */}
        <View style={styles.filterContainer}>
          <FlatList
            data={filterOptions}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.key}
            renderItem={({ item }) => (
              <FilterButton
                option={item}
                isActive={filter === item.key}
                onPress={() => setFilter(item.key)}
              />
            )}
            contentContainerStyle={styles.filterList}
          />
        </View>

        {/* Notifications List */}
        <FlatList
          data={filteredNotifications}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <NotificationCard notification={item} />}
          style={styles.notificationsList}
          contentContainerStyle={styles.notificationsContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#DA1F62']}
              tintColor="#DA1F62"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={styles.emptyTitle}>No notifications</Text>
              <Text style={styles.emptyMessage}>
                {filter === 'all' ? 
                  'You\'re all caught up!' : 
                  `No ${filterOptions.find(f => f.key === filter)?.label.toLowerCase()} notifications`
                }
              </Text>
            </View>
          }
        />
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(218, 31, 98, 0.2)',
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#DA1F62',
    textShadowColor: 'rgba(218, 31, 98, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  headerSubtitle: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: '#8A8A8A',
    marginTop: 2,
  },
  settingsButton: {
    padding: 8,
  },
  filterContainer: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  filterList: {
    paddingHorizontal: 15,
    gap: 10,
  },
  filterButton: {
    borderRadius: 20,
    overflow: 'hidden',
    marginRight: 10,
  },
  activeFilterButton: {
    transform: [{ scale: 1.05 }],
  },
  filterGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 6,
  },
  filterIcon: {
    fontSize: 16,
  },
  filterText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: '#8A8A8A',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  notificationsList: {
    flex: 1,
    paddingHorizontal: 15,
  },
  notificationsContent: {
    paddingVertical: 10,
  },
  notificationCard: {
    marginVertical: 6,
    borderRadius: 16,
    overflow: 'hidden',
  },
  unreadCard: {
    borderWidth: 1,
    borderColor: 'rgba(218, 31, 98, 0.3)',
  },
  cardGradient: {
    padding: 16,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    position: 'relative',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 20,
  },
  textContent: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    flex: 1,
  },
  unreadTitle: {
    color: '#DA1F62',
  },
  timestamp: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#8A8A8A',
    marginLeft: 8,
  },
  message: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#CCCCCC',
    lineHeight: 20,
    marginBottom: 8,
  },
  giftDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  giftText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#FF6B6B',
  },
  xpDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  xpText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#4ECDC4',
  },
  unreadDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DA1F62',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: '#8A8A8A',
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default NexusPulseScreen;

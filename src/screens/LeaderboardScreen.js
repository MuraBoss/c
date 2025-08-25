import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, ActivityIndicator, SafeAreaView } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { getTopGiftSenders, getTopGiftReceivers, getUserGiftStats } from '../services/giftService';
import { useAuth } from '../contexts/AuthContext';

const LeaderboardScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('senders');
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userStats, setUserStats] = useState({ sent: 0, received: 0 });
  const [userRank, setUserRank] = useState(null);

  useEffect(() => {
    loadLeaderboard();
    loadUserStats();
  }, [activeTab]);

  const loadLeaderboard = async () => {
    try {
      setLoading(true);
      const data = activeTab === 'senders' 
        ? await getTopGiftSenders(50)
        : await getTopGiftReceivers(50);
      
      setLeaders(data);
      
      // Find current user's rank
      if (user) {
        const userInLeaders = data.find(leader => leader.id === user.uid);
        if (userInLeaders) {
          setUserRank(userInLeaders.rank);
        }
      }
    } catch (error) {
      console.error('Error loading leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserStats = async () => {
    if (!user) return;
    
    try {
      const stats = await getUserGiftStats(user.uid);
      setUserStats(stats);
    } catch (error) {
      console.error('Error loading user stats:', error);
    }
  };

  const renderLeaderItem = ({ item, index }) => {
    const isCurrentUser = user && item.id === user.uid;
    
    return (
      <View style={[
        styles.leaderItem, 
        isCurrentUser && { backgroundColor: colors.primary + '20' }
      ]}>
        <View style={styles.rankContainer}>
          <Text style={[styles.rank, { color: colors.textSecondary }]}>
            {item.rank}
          </Text>
          {item.rank <= 3 && (
            <Ionicons 
              name={
                item.rank === 1 ? 'trophy' :
                item.rank === 2 ? 'medal' : 'ribbon'
              }
              size={20}
              color={
                item.rank === 1 ? '#FFD700' :
                item.rank === 2 ? '#C0C0C0' : '#CD7F32'
              }
              style={styles.rankIcon}
            />
          )}
        </View>
        
        <Image 
          source={{ uri: item.photoURL || 'https://via.placeholder.com/40' }} 
          style={styles.avatar}
          defaultSource={require('../assets/default-avatar.png')}
        />
        
        <View style={styles.userInfo}>
          <Text 
            style={[styles.username, { color: colors.text }]}
            numberOfLines={1}
          >
            {item.displayName || 'Anonymous'}
            {isCurrentUser && ' (You)'}
          </Text>
          <Text style={[styles.giftCount, { color: colors.textSecondary }]}>
            {activeTab === 'senders' ? 'Sent ' : 'Received '}
            {item.count} gift{item.count !== 1 ? 's' : ''}
          </Text>
        </View>
        
        {isCurrentUser && (
          <View style={[styles.rankBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.rankBadgeText}>#{item.rank}</Text>
          </View>
        )}
      </View>
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity
        style={[
          styles.tabButton,
          activeTab === 'senders' && [styles.activeTab, { borderBottomColor: colors.primary }]
        ]}
        onPress={() => setActiveTab('senders')}
      >
        <Ionicons 
          name="gift-outline" 
          size={20} 
          color={activeTab === 'senders' ? colors.primary : colors.textSecondary}
        />
        <Text 
          style={[
            styles.tabText,
            { color: activeTab === 'senders' ? colors.primary : colors.textSecondary }
          ]}
        >
          Top Senders
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity
        style={[
          styles.tabButton,
          activeTab === 'receivers' && [styles.activeTab, { borderBottomColor: colors.primary }]
        ]}
        onPress={() => setActiveTab('receivers')}
      >
        <Ionicons 
          name="star-outline" 
          size={20} 
          color={activeTab === 'receivers' ? colors.primary : colors.textSecondary}
        />
        <Text 
          style={[
            styles.tabText,
            { color: activeTab === 'receivers' ? colors.primary : colors.textSecondary }
          ]}
        >
          Top Receivers
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderUserStats = () => (
    <View style={[styles.userStats, { backgroundColor: colors.surface }]}>
      <View style={styles.statItem}>
        <Text style={[styles.statValue, { color: colors.primary }]}>
          {userStats.sent}
        </Text>
        <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
          Gifts Sent
        </Text>
      </View>
      
      <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
      
      <View style={styles.statItem}>
        <Text style={[styles.statValue, { color: colors.primary }]}>
          {userStats.received}
        </Text>
        <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
          Gifts Received
        </Text>
      </View>
      
      {userRank && (
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            #{userRank}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            Your Rank
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>
          Gift Leaderboard
        </Text>
        
        {renderHeader()}
        
        {user && renderUserStats()}
        
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={leaders}
            renderItem={renderLeaderItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.leaderboard}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No {activeTab === 'senders' ? 'senders' : 'receivers'} found
              </Text>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomWidth: 2,
  },
  tabText: {
    marginLeft: 8,
    fontWeight: '600',
    fontSize: 16,
  },
  userStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    height: '60%',
    alignSelf: 'center',
    opacity: 0.5,
  },
  leaderboard: {
    paddingBottom: 16,
  },
  leaderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  rankContainer: {
    width: 32,
    alignItems: 'center',
    marginRight: 12,
  },
  rank: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  rankIcon: {
    position: 'absolute',
    top: -8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontWeight: '600',
    marginBottom: 2,
  },
  giftCount: {
    fontSize: 12,
    opacity: 0.8,
  },
  rankBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  rankBadgeText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
  },
});

export default LeaderboardScreen;

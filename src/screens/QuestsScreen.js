import React, { useState, useEffect, useContext, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator,
  RefreshControl,
  AppState
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { XPContext } from '../contexts/XPContext';
import { useFocusEffect } from '@react-navigation/native';
import questService, { QUEST_TYPES } from '../services/questService';
import { getQuestProgress } from '../data/quests';
import QuestCompleteAnimation from '../components/QuestCompleteAnimation';
import notificationService from '../services/notificationService';

const QuestCard = ({ quest, onClaim, isClaiming }) => {
  const progress = getQuestProgress(quest);
  const isCompleted = progress >= 100;
  const isClaimed = quest.isClaimed || false;

  return (
    <View style={[styles.questCard, isCompleted && !isClaimed && styles.completedQuest]}>
      <View style={styles.questContent}>
        <Text style={styles.questTitle}>{quest.title}</Text>
        <Text style={styles.questDescription}>{quest.description}</Text>
        
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${progress}%` }
              ]} 
            />
          </View>
          <Text style={styles.progressText}>{progress}%</Text>
        </View>
        
        <View style={styles.questFooter}>
          <View style={styles.rewardsContainer}>
            <View style={styles.rewardBadge}>
              <MaterialIcons name="star" size={16} color="#FFD700" />
              <Text style={styles.rewardText}>{quest.rewards.xp} XP</Text>
            </View>
            <View style={[styles.rewardBadge, styles.gemBadge]}>
              <MaterialIcons name="diamond" size={16} color="#4FC3F7" />
              <Text style={styles.rewardText}>{quest.rewards.gems}</Text>
            </View>
          </View>
          
          {isClaimed ? (
            <View style={styles.claimedBadge}>
              <MaterialIcons name="check-circle" size={20} color="#4CAF50" />
              <Text style={styles.claimedText}>Claimed</Text>
            </View>
          ) : (
            <TouchableOpacity 
              style={[
                styles.claimButton, 
                (!isCompleted || isClaiming) && styles.claimButtonDisabled
              ]}
              onPress={() => onClaim(quest)}
              disabled={!isCompleted || isClaiming}
            >
              {isClaiming ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.claimButtonText}>Claim</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const QuestSection = ({ title, quests, onClaim, claimingId }) => (
  <View style={styles.section}>
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
    
    {quests.length === 0 ? (
      <View style={styles.emptyState}>
        <MaterialIcons name="assignment-turned-in" size={48} color="#666" />
        <Text style={styles.emptyText}>No quests available</Text>
      </View>
    ) : (
      quests.map(quest => (
        <QuestCard 
          key={quest.id} 
          quest={quest} 
          onClaim={onClaim}
          isClaiming={claimingId === quest.id}
        />
      ))
    )}
  </View>
);

const QuestsScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { addXP } = useContext(XPContext);
  const [activeTab, setActiveTab] = useState('daily');
  const [quests, setQuests] = useState({
    daily: [],
    weekly: []
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [claimingId, setClaimingId] = useState(null);
  const [showCompletion, setShowCompletion] = useState(false);
  const [completedQuest, setCompletedQuest] = useState(null);
  const [appState, setAppState] = useState(AppState.currentState);

  // Handle app state changes
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (appState.match(/inactive|background/) && nextAppState === 'active') {
        // App came to foreground, check for new quests
        loadQuests(false);
      }
      setAppState(nextAppState);
    });

    return () => {
      subscription.remove();
    };
  }, [appState]);

  // Load quests when screen is focused
  useFocusEffect(
    useCallback(() => {
      loadQuests();
      
      // Initialize notifications when component mounts
      notificationService.initializeNotifications(navigation);
      
      // Set up notification listener
      const subscription = Notifications.addNotificationResponseReceivedListener(
        (response) => {
          notificationService.handleNotificationResponse(response, navigation);
        }
      );
      
      return () => {
        subscription.remove();
      };
    }, [])
  );

  const loadQuests = async (showLoading = true) => {
    try {
      if (showLoading) setIsLoading(true);
      
      const questsData = await questService.getUserQuests(user.uid);
      
      // Check for newly refreshed quests
      const now = new Date();
      const lastUpdated = questsData.lastUpdated ? new Date(questsData.lastUpdated) : now;
      const isNewDay = now.getDate() !== lastUpdated.getDate();
      
      setQuests({
        daily: questsData.dailyQuests || [],
        weekly: questsData.weeklyQuests || []
      });
      
      // Show notification for new quests
      if (isNewDay) {
        const hasDailyQuests = (questsData.dailyQuests || []).length > 0;
        if (hasDailyQuests) {
          notificationService.showNewQuestsNotification(false);
        }
        
        // Check for new week (Monday)
        if (now.getDay() === 1) {
          const hasWeeklyQuests = (questsData.weeklyQuests || []).length > 0;
          if (hasWeeklyQuests) {
            notificationService.showNewQuestsNotification(true);
          }
        }
      }
    } catch (error) {
      console.error('Error loading quests:', error);
      // Show error to user
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleClaimReward = async (quest) => {
    try {
      setClaimingId(quest.id);
      const result = await questService.claimQuestReward(
        user.uid, 
        activeTab, 
        quest.id
      );
      
      // Show completion animation
      setCompletedQuest(quest);
      setShowCompletion(true);
      
      // Show notification
      notificationService.showQuestCompletedNotification(quest);
      
      // Update local state after a short delay
      setTimeout(() => {
        loadQuests(false);
      }, 1000);
      
    } catch (error) {
      console.error('Error claiming reward:', error);
      // Show error message to user
    } finally {
      setClaimingId(null);
    }
  };
  
  const handleAnimationComplete = () => {
    setShowCompletion(false);
    setCompletedQuest(null);
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    loadQuests(false);
  };

  useEffect(() => {
    loadQuests();
  }, []);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6e45e2" />
        <Text style={styles.loadingText}>Loading quests...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {showCompletion && completedQuest && (
        <QuestCompleteAnimation 
          quest={completedQuest} 
          onComplete={handleAnimationComplete}
        />
      )}
      
      <LinearGradient
        colors={['#0f0c29', '#302b63', '#24243e']}
        style={styles.gradient}
      >
      <View style={styles.header}>
        <Text style={styles.title}>Quests</Text>
        <Text style={styles.subtitle}>Complete quests to earn rewards</Text>
      </View>
      
      <View style={styles.tabs}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'daily' && styles.activeTab]}
          onPress={() => setActiveTab('daily')}
        >
          <MaterialIcons 
            name="wb-sunny" 
            size={20} 
            color={activeTab === 'daily' ? '#fff' : '#aaa'} 
          />
          <Text style={[styles.tabText, activeTab === 'daily' && styles.activeTabText]}>
            Daily
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'weekly' && styles.activeTab]}
          onPress={() => setActiveTab('weekly')}
        >
          <MaterialIcons 
            name="date-range" 
            size={20} 
            color={activeTab === 'weekly' ? '#fff' : '#aaa'} 
          />
          <Text style={[styles.tabText, activeTab === 'weekly' && styles.activeTabText]}>
            Weekly
          </Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView 
        style={styles.questsContainer}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={['#6e45e2']}
            tintColor="#6e45e2"
          />
        }
      >
        <QuestSection 
          title={activeTab === 'daily' ? 'Daily Quests' : 'Weekly Quests'}
          quests={activeTab === 'daily' ? quests.daily : quests.weekly}
          onClaim={handleClaimReward}
          claimingId={claimingId}
        />
      </ScrollView>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  gradient: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f0c29',
  },
  loadingText: {
    color: '#fff',
    marginTop: 10,
    fontFamily: 'Inter-Medium',
  },
  header: {
    padding: 20,
    paddingBottom: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    fontFamily: 'Inter-Bold',
  },
  subtitle: {
    fontSize: 16,
    color: '#aaa',
    marginTop: 5,
    fontFamily: 'Inter-Regular',
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    padding: 5,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: 'rgba(110, 69, 226, 0.5)',
  },
  tabText: {
    color: '#aaa',
    marginLeft: 8,
    fontFamily: 'Inter-Medium',
  },
  activeTabText: {
    color: '#fff',
    fontFamily: 'Inter-SemiBold',
  },
  questsContainer: {
    flex: 1,
    paddingHorizontal: 15,
  },
  section: {
    marginBottom: 25,
  },
  sectionHeader: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    fontFamily: 'Inter-Bold',
  },
  questCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: 'rgba(110, 69, 226, 0.5)',
  },
  completedQuest: {
    borderLeftColor: '#4CAF50',
  },
  questContent: {
    flex: 1,
  },
  questTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
    fontFamily: 'Inter-SemiBold',
  },
  questDescription: {
    fontSize: 14,
    color: '#bbb',
    marginBottom: 12,
    fontFamily: 'Inter-Regular',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 3,
    overflow: 'hidden',
    marginRight: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#6e45e2',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: '#aaa',
    fontFamily: 'Inter-Medium',
    minWidth: 36,
    textAlign: 'right',
  },
  questFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rewardsContainer: {
    flexDirection: 'row',
  },
  rewardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 8,
  },
  gemBadge: {
    backgroundColor: 'rgba(79, 195, 247, 0.2)',
  },
  rewardText: {
    color: '#fff',
    fontSize: 12,
    marginLeft: 4,
    fontFamily: 'Inter-Medium',
  },
  claimButton: {
    backgroundColor: '#6e45e2',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 6,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimButtonDisabled: {
    backgroundColor: 'rgba(110, 69, 226, 0.5)',
  },
  claimButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
  },
  claimedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  claimedText: {
    color: '#4CAF50',
    fontSize: 14,
    marginLeft: 4,
    fontFamily: 'Inter-Medium',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
  },
  emptyText: {
    color: '#666',
    marginTop: 10,
    textAlign: 'center',
    fontFamily: 'Inter-Medium',
  },
});

export default QuestsScreen;

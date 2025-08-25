import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  getUserProfile, 
  updateUserProfile, 
  getReceivedGifts, 
  getGems, 
  addGems,
  getUserXPData,
  getXPHistory,
  getAchievements
} from '../services/firebaseService';
import { useXP } from '../contexts/XPContext';
import { unlockSecret, isSecretTriggered } from '../services/secretService';
import { useAuth } from '../contexts/AuthContext';
import { useChiChiState } from '../contexts/ChiChiStateContext';
import * as ImagePicker from 'expo-image-picker';
import XPBar from '../components/XPBar';
import DailyStreak from '../components/DailyStreak';
import ChiChiStatus from '../components/ChiChiStatus';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';

const ProfileScreen = ({ navigation, route }) => {
  const { currentUser } = useAuth();
  const { addStatus: triggerStatus } = useChiChiState();
  const [user, setUser] = useState(null);
  const [showChiChiStatus, setShowChiChiStatus] = useState(false);
  const [chiChiMessage, setChiChiMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [tempDisplayName, setTempDisplayName] = useState('');
  const [tempBio, setTempBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [recentGifts, setRecentGifts] = useState([]);
  const [gems, setGems] = useState(0);
  const [buyingGems, setBuyingGems] = useState(false);
  const [xpData, setXpData] = useState({
    level: 1,
    xp: 0,
    xpToNextLevel: 100,
    progress: 0,
    totalXPEarned: 0
  });
  const [achievements, setAchievements] = useState([]);
  const [xpHistory, setXpHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('activity'); // 'activity' or 'achievements'
  const [xpData, setXpData] = useState({
    level: 1,
    xp: 0,
    xpToNextLevel: 100,
  });
  
  // Animation values
  const chiChiBubbleOpacity = useRef(new Animated.Value(0)).current;
  const chiChiBubbleScale = useRef(new Animated.Value(0.8)).current;
  const chiChiBubblePosition = useRef(new Animated.Value(-20)).current;
  
  // Check if viewing another user's profile
  const isViewingOtherProfile = Boolean(
    route?.params?.userId && 
    currentUser?.uid && 
    route.params.userId !== currentUser.uid
  );
  
  // Get XP data from context
  const { 
    level, 
    xp, 
    progress, 
    xpToNextLevel, 
    dailyStreak, 
    canClaimDailyReward,
    claimDailyReward 
  } = useXP();

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        if (currentUser) {
          // Load user profile
          const [userData, userGems, gifts, xpData, achievementsData, xpHistoryData] = await Promise.all([
            getUserProfile(currentUser.uid),
            getGems(currentUser.uid),
            getReceivedGifts(currentUser.uid, 5),
            getUserXPData(currentUser.uid),
            getAchievements(currentUser.uid),
            getXPHistory(currentUser.uid, 10)
          ]);
          
          setUser(userData);
          setTempDisplayName(userData?.displayName || '');
          setTempBio(userData?.bio || '');
          setGems(userGems);
          setRecentGifts(gifts);
          setXpData(xpData);
          setAchievements(achievementsData);
          setXpHistory(xpHistoryData);
          
          // Set up real-time listener for XP updates
          const xpUnsubscribe = onSnapshot(doc(db, 'users', currentUser.uid), (doc) => {
            if (doc.exists()) {
              const data = doc.data();
              setXpData(prev => ({
                ...prev,
                level: data.level || 1,
                xp: data.xp || 0,
                xpToNextLevel: data.xpToNextLevel || 100,
                totalXPEarned: data.totalXPEarned || 0
              }));
            }
          });
          
          return () => xpUnsubscribe();
        }
      } catch (error) {
        console.error('Error loading profile data:', error);
        Alert.alert('Error', 'Failed to load profile data');
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [currentUser]);

  const renderAchievementBadge = (achievement) => (
    <View key={achievement.id} style={styles.achievementBadge}>
      <View style={styles.achievementIcon}>
        <Text style={styles.achievementEmoji}>{achievement.emoji || '🏆'}</Text>
      </View>
      <Text style={styles.achievementTitle}>{achievement.name}</Text>
      <Text style={styles.achievementDescription} numberOfLines={2}>
        {achievement.description}
      </Text>
      <Text style={styles.achievementDate}>
        {achievement.earnedAt ? new Date(achievement.earnedAt).toLocaleDateString() : 'Locked'}
      </Text>
    </View>
  );

  const renderXPEvent = (event, index) => (
    <View key={`${event.id}_${index}`} style={styles.xpEvent}>
      <View style={styles.xpEventIcon}>
        <Text>{XP_ACTION_ICONS[event.type] || '✨'}</Text>
      </View>
      <View style={styles.xpEventDetails}>
        <Text style={styles.xpEventTitle}>
          +{event.amount} XP • {event.type.split('_').map(word => 
            word.charAt(0).toUpperCase() + word.slice(1)
          ).join(' ')}
        </Text>
        <Text style={styles.xpEventTime}>
          {event.timestamp?.toDate ? 
            formatDistanceToNow(event.timestamp.toDate(), { addSuffix: true }) : 
            'Just now'}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={['#1A1A2E', '#16213E']}
        style={styles.container}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Achievements</Text>
            <TouchableOpacity 
              style={styles.analyticsButton}
              onPress={() => navigation.navigate('XPAnalytics')}
            >
              <MaterialIcons name="analytics" size={20} color="#6C5CE7" />
              <Text style={styles.analyticsButtonText}>Analytics</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity 
            style={styles.settingsButton}
            onPress={() => navigation.navigate('Settings')}
          >
            <Ionicons name="settings-outline" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        
        {/* User Info */}
        <View style={styles.profileHeader}>
          <TouchableOpacity 
            style={styles.avatarContainer}
            onPress={() => navigation.navigate('Avatar')}
          >
            <Image 
              source={{ uri: user?.photoURL || 'https://via.placeholder.com/100' }} 
              style={styles.avatar}
            />
            <View style={styles.avatarEditOverlay}>
              <Ionicons name="camera" size={20} color="#fff" />
            </View>
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>{xpData.level}</Text>
            </View>
          </TouchableOpacity>
          
          <View style={styles.profileInfo}>
            <View style={styles.nameContainer}>
              <Text style={styles.displayName} numberOfLines={1}>
                {user?.displayName || 'Anonymous'}
              </Text>
              <TouchableOpacity 
                style={styles.editButton}
                onPress={() => setEditModalVisible(true)}
              >
                <Ionicons name="pencil" size={16} color="#6C5CE7" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.username}>@{user?.username || 'user'}</Text>
            
            <View style={styles.statsContainer}>
              <TouchableOpacity 
                style={styles.statItem}
                onPress={() => navigation.navigate('Followers')}
              >
                <Text style={styles.statValue}>1.2K</Text>
                <Text style={styles.statLabel}>Followers</Text>
              </TouchableOpacity>
              
              <View style={styles.statDivider} />
              
              <TouchableOpacity 
                style={styles.statItem}
                onPress={() => navigation.navigate('Following')}
              >
                <Text style={styles.statValue}>856</Text>
                <Text style={styles.statLabel}>Following</Text>
              </TouchableOpacity>
              
              <View style={styles.statDivider} />
              
              <TouchableOpacity 
                style={styles.statItem}
                onPress={() => navigation.navigate('Gems')}
              >
                <Text style={[styles.statValue, { color: '#FFD700' }]}>{gems}</Text>
                <Text style={styles.statLabel}>Gems</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        
        <View style={styles.bioContainer}>
          <Text style={styles.bioText}>
            {user?.bio || 'No bio yet. Tap to edit your profile.'}
          </Text>
        </View>
        
        {/* XP Progress */}
        <View style={styles.xpContainer}>
          <View style={styles.xpHeader}>
            <Text style={styles.sectionTitle}>Level {xpData.level}</Text>
            <Text style={styles.xpTotal}>
              {xpData.xp.toLocaleString()} / {xpData.xpToNextLevel.toLocaleString()} XP
            </Text>
          </View>
          <View style={styles.xpBarContainer}>
            <View style={styles.xpBarBackground}>
              <Animated.View 
                style={[
                  styles.xpBarFill,
                  { 
                    width: `${Math.min(100, (xpData.xp / xpData.xpToNextLevel) * 100)}%`,
                    backgroundColor: '#6C5CE7',
                  }
                ]} 
              />
            </View>
            <Text style={styles.xpNextLevel}>
              Next: Level {xpData.level + 1}
            </Text>
          </View>
        </View>
        
        {/* Settings Section */}
        <View style={styles.settingsSection}>
          <Text style={styles.sectionTitle}>Settings</Text>
          
          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => navigation.navigate('NotificationSettings')}
          >
            <View style={styles.settingIconContainer}>
              <Ionicons name="notifications-outline" size={20} color="#8a2be2" />
            </View>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingTitle}>Notifications</Text>
              <Text style={styles.settingSubtitle}>Manage your notification preferences</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
          
          <View style={styles.settingDivider} />
          
          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => navigation.navigate('Favorites')}
          >
            <View style={styles.settingIconContainer}>
              <Ionicons name="bookmark-outline" size={20} color="#8a2be2" />
            </View>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingTitle}>Saved Articles</Text>
              <Text style={styles.settingSubtitle}>View your saved articles and matches</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
          
          <View style={styles.settingDivider} />
          
          <TouchableOpacity style={styles.settingItem}>
            <View style={styles.settingIconContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="#8a2be2" />
            </View>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingTitle}>Privacy</Text>
              <Text style={styles.settingSubtitle}>Control your privacy settings</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
          
          <View style={styles.settingDivider} />
          
          <TouchableOpacity style={styles.settingItem}>
            <View style={styles.settingIconContainer}>
              <Ionicons name="help-circle-outline" size={20} color="#8a2be2" />
            </View>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingTitle}>Help & Support</Text>
              <Text style={styles.settingSubtitle}>Get help and contact support</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
          
          <View style={styles.settingDivider} />
          
          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => navigation.navigate('TestNotification')}
          >
            <View style={styles.settingIconContainer}>
              <Ionicons name="notifications-outline" size={20} color="#8a2be2" />
            </View>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingTitle}>Test Notifications</Text>
              <Text style={styles.settingSubtitle}>Test notification functionality</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
        </View>
        
        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity 
            style={[
              styles.tab, 
              activeTab === 'activity' && styles.activeTab
            ]}
            onPress={() => setActiveTab('activity')}
          >
            <Text style={[
              styles.tabText,
              activeTab === 'activity' && styles.activeTabText
            ]}>
              Activity
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[
              styles.tab, 
              activeTab === 'achievements' && styles.activeTab
            ]}
            onPress={() => setActiveTab('achievements')}
          >
            <Text style={[
              styles.tabText,
              activeTab === 'achievements' && styles.activeTabText
            ]}>
              Achievements
            </Text>
          </TouchableOpacity>
        </View>
        
        {/* Content based on active tab */}
        {activeTab === 'activity' ? (
          <View style={styles.activityContainer}>
            <Text style={styles.sectionSubtitle}>Recent Activity</Text>
            {xpHistory.length > 0 ? (
              xpHistory.map((event, index) => renderXPEvent(event, index))
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="time-outline" size={40} color="#555" />
                <Text style={styles.emptyStateText}>No activity yet</Text>
                <Text style={styles.emptyStateSubtext}>Start chatting and earning XP!</Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.achievementsContainer}>
            <View style={styles.achievementsHeader}>
              <Text style={styles.sectionSubtitle}>Achievements</Text>
              <Text style={styles.achievementsCount}>
                {achievements.filter(a => a.earned).length} / {achievements.length}
              </Text>
            </View>
            
            <View style={styles.achievementsGrid}>
              {achievements.length > 0 ? (
                achievements.map(renderAchievementBadge)
              ) : (
                <View style={styles.emptyState}>
                  <Ionicons name="trophy-outline" size={40} color="#555" />
                  <Text style={styles.emptyStateText}>No achievements yet</Text>
                  <Text style={styles.emptyStateSubtext}>Keep using the app to unlock achievements!</Text>
                </View>
              )}
            </View>
          </View>
        )}
        
        {/* Edit Profile Modal */}
        <Modal
          visible={editModalVisible}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setEditModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <LinearGradient
                colors={['#1a1a2e', '#16213e']}
                style={styles.modalGradient}
              >
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Edit Profile</Text>
                  <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                    <Ionicons name="close" size={24} color="white" />
                  </TouchableOpacity>
                </View>
                
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Display Name</Text>
                  <TextInput
                    style={styles.textInput}
                    value={tempDisplayName}
                    onChangeText={(text) => setTempDisplayName(text)}
                    placeholder="Enter display name"
                    placeholderTextColor="#8A8A8A"
                    maxLength={30}
                  />
                </View>
                
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Bio</Text>
                  <TextInput
                    style={[styles.textInput, styles.bioInput]}
                    value={tempBio}
                    onChangeText={(text) => setTempBio(text)}
                    placeholder="Tell us about yourself..."
                    placeholderTextColor="#8A8A8A"
                    multiline
                    maxLength={150}
                  />
                </View>
                
                <View style={styles.modalButtons}>
                  <TouchableOpacity 
                    style={styles.cancelButton}
                    onPress={() => setEditModalVisible(false)}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.saveButton}
                    onPress={() => handleSaveProfile()}
                  >
                    <LinearGradient
                      colors={['#DA1F62', '#8A2BE2']}
                      style={styles.saveButtonGradient}
                    >
                      <Text style={styles.saveButtonText}>Save</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </View>
          </View>
        </Modal>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1A1A2E',
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 1000,
    maxWidth: '80%',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  analyticsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(108, 92, 231, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(108, 92, 231, 0.5)',
  },
  analyticsButtonText: {
    color: '#6C5CE7',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  content: {
    flex: 1,
  },
  profileContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(26, 26, 46, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
  },
  avatarText: {
    fontSize: 36,
    fontFamily: 'Inter-Bold',
    color: '#DA1F62',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 5,
  },
  levelContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
  },
  levelText: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#DA1F62',
    marginBottom: 8,
  },
  xpBarContainer: {
    width: '80%',
    alignItems: 'center',
  },
  xpBarBackground: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    marginBottom: 4,
  },
  xpBarFill: {
    height: 8,
    borderRadius: 4,
  },
  xpText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#8A8A8A',
  },
  username: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: 'white',
    marginBottom: 5,
  },
  bio: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#8A8A8A',
    textAlign: 'center',
    marginBottom: 20,
  },
  recentGiftsContainer: {
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  giftsScrollView: {
    flexDirection: 'row',
  },
  giftItem: {
    alignItems: 'center',
    marginRight: 16,
    width: 80,
  },
  giftIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  giftIcon: {
    fontSize: 24,
  },
  giftName: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 2,
  },
  giftSender: {
    fontSize: 10,
    fontFamily: 'Inter-Regular',
    color: '#B0B0B0',
    textAlign: 'center',
  },
  noGiftsContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  noGiftsText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: '#B0B0B0',
    marginBottom: 4,
  },
  noGiftsSubtext: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#808080',
  },
  gemsContainer: {
    alignItems: 'flex-end',
  },
  gemsDisplay: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  gemsGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  gemsIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  gemsText: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    marginRight: 4,
  },
  gemsAdd: {
    marginLeft: 2,
  },
  gemsLoader: {
    marginLeft: 2,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  statBox: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: '#DA1F62',
  },
  statLabel: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#8A8A8A',
    marginTop: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 15,
  },
  postButton: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  cameraButton: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  buttonText: {
    color: 'white',
    fontFamily: 'Inter-Medium',
    fontSize: 16,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 25,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 20,
  },
  activeTab: {
    backgroundColor: 'rgba(218, 31, 98, 0.3)',
  },
  tabText: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#8A8A8A',
  },
  activeTabText: {
    color: 'white',
  },
  postsContainer: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  postCard: {
    marginBottom: 15,
    borderRadius: 15,
    overflow: 'hidden',
  },
  postGradient: {
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
  },
  imageContainer: {
    marginBottom: 10,
  },
  imagePlaceholder: {
    height: 200,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  postContent: {
    color: 'white',
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  postStats: {
    flexDirection: 'row',
    gap: 15,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    color: '#8A8A8A',
    fontFamily: 'Inter-Medium',
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 20,
    overflow: 'hidden',
  },
  modalGradient: {
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: 'white',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    padding: 12,
    color: 'white',
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  bioInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },
  cancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: 'white',
    fontFamily: 'Inter-Medium',
    fontSize: 16,
  },
  saveButton: {
    flex: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  saveButtonGradient: {
    padding: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontFamily: 'Inter-Bold',
    fontSize: 16,
  },
  
  // Settings Section Styles
  settingsSection: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    margin: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  settingIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(138, 43, 226, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    marginBottom: 2,
  },
  settingSubtitle: {
    color: '#8A8A8F',
    fontSize: 13,
    fontFamily: 'Inter-Regular',
  },
  settingDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginLeft: 52,
  },
});

export default ProfileScreen;

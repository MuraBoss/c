import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { mockVibePods, podCategories, getPodsByCategory, getActivePods } from '../data/vibePods';

const { width } = Dimensions.get('window');

const VibePodsScreen = ({ navigation }) => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [joinedPods, setJoinedPods] = useState(new Set());
  const [currentPods, setCurrentPods] = useState(mockVibePods);

  useEffect(() => {
    setCurrentPods(getPodsByCategory(selectedCategory));
  }, [selectedCategory]);

  const handleJoinPod = (pod) => {
    if (joinedPods.has(pod.id)) {
      // Leave pod
      setJoinedPods(prev => {
        const newSet = new Set(prev);
        newSet.delete(pod.id);
        return newSet;
      });
      Alert.alert('Left Pod', `You left "${pod.name}"`);
    } else {
      // Join pod
      if (pod.participantCount >= pod.maxParticipants) {
        Alert.alert('Pod Full', 'This pod is currently full. Try again later.');
        return;
      }
      setJoinedPods(prev => new Set([...prev, pod.id]));
      Alert.alert('Joined Pod', `Welcome to "${pod.name}"!`);
    }
  };

  const CategoryFilter = ({ category }) => (
    <TouchableOpacity
      style={styles.categoryCard}
      onPress={() => setSelectedCategory(category.id)}
    >
      <LinearGradient
        colors={selectedCategory === category.id ? category.colors : ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
        style={[styles.categoryGradient, selectedCategory === category.id && styles.selectedCategory]}
      >
        <Text style={styles.categoryIcon}>{category.icon}</Text>
        <Text style={[styles.categoryName, selectedCategory === category.id && styles.selectedCategoryName]}>
          {category.name}
        </Text>
      </LinearGradient>
    </TouchableOpacity>
  );

  const ParticipantAvatar = ({ participant, size = 32 }) => (
    <View style={[styles.participantAvatar, { width: size, height: size }]}>
      <Text style={[styles.participantEmoji, { fontSize: size * 0.6 }]}>
        {participant.avatar}
      </Text>
      {participant.isSpeaking && (
        <View style={[styles.speakingIndicator, { width: size + 4, height: size + 4 }]} />
      )}
      {participant.isMuted && (
        <View style={styles.mutedIndicator}>
          <Ionicons name="mic-off" size={size * 0.3} color="#FF4444" />
        </View>
      )}
    </View>
  );

  const PodCard = ({ pod }) => {
    const isJoined = joinedPods.has(pod.id);
    const isFull = pod.participantCount >= pod.maxParticipants;

    return (
      <TouchableOpacity
        style={styles.podCard}
        onPress={() => navigation?.navigate('VibePodRoom', { podId: pod.id })}
      >
        <LinearGradient
          colors={isJoined ? pod.colors : ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
          style={styles.podGradient}
        >
          {/* Pod Header */}
          <View style={styles.podHeader}>
            <View style={styles.podInfo}>
              <Text style={[styles.podName, isJoined && styles.joinedPodName]}>
                {pod.name}
              </Text>
              <Text style={styles.podDescription}>{pod.description}</Text>
            </View>
            <View style={styles.podStatus}>
              <View style={[styles.statusDot, { backgroundColor: pod.isActive ? '#00FF88' : '#8A8A8A' }]} />
              <Text style={styles.participantCount}>
                {pod.participantCount}/{pod.maxParticipants}
              </Text>
            </View>
          </View>

          {/* Participants Preview */}
          <View style={styles.participantsSection}>
            <Text style={styles.participantsLabel}>In this pod:</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              style={styles.participantsScroll}
            >
              {pod.participants.slice(0, 6).map((participant) => (
                <View key={participant.id} style={styles.participantItem}>
                  <ParticipantAvatar participant={participant} size={28} />
                  <Text style={styles.participantName} numberOfLines={1}>
                    {participant.name.split(' ')[0]}
                  </Text>
                </View>
              ))}
              {pod.participants.length > 6 && (
                <View style={styles.moreParticipants}>
                  <Text style={styles.moreText}>+{pod.participants.length - 6}</Text>
                </View>
              )}
            </ScrollView>
          </View>

          {/* Join/Leave Button */}
          <TouchableOpacity
            style={[
              styles.joinButton,
              isJoined && styles.leaveButton,
              isFull && !isJoined && styles.fullButton
            ]}
            onPress={() => handleJoinPod(pod)}
            disabled={isFull && !isJoined}
          >
            <LinearGradient
              colors={
                isFull && !isJoined 
                  ? ['#666666', '#444444']
                  : isJoined 
                    ? ['#FF4444', '#CC3333']
                    : ['#DA1F62', '#8A2BE2']
              }
              style={styles.joinButtonGradient}
            >
              <Ionicons 
                name={
                  isFull && !isJoined 
                    ? "lock-closed" 
                    : isJoined 
                      ? "exit-outline" 
                      : "enter-outline"
                } 
                size={16} 
                color="white" 
              />
              <Text style={styles.joinButtonText}>
                {isFull && !isJoined ? 'Full' : isJoined ? 'Leave' : 'Join'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>🎙️ Vibe Pods</Text>
          <TouchableOpacity style={styles.headerButton}>
            <Ionicons name="settings-outline" size={24} color="#DA1F62" />
          </TouchableOpacity>
        </View>

        {/* Active Pods Summary */}
        <View style={styles.summaryContainer}>
          <LinearGradient
            colors={['rgba(218, 31, 98, 0.2)', 'rgba(138, 43, 226, 0.2)']}
            style={styles.summaryCard}
          >
            <View style={styles.summaryInfo}>
              <Text style={styles.summaryTitle}>Live Now</Text>
              <Text style={styles.summaryText}>
                {getActivePods().length} active pods • {joinedPods.size} joined
              </Text>
            </View>
            <View style={styles.summaryIcon}>
              <Ionicons name="radio" size={32} color="#DA1F62" />
            </View>
          </LinearGradient>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Category Filters */}
          <View style={styles.categoriesSection}>
            <Text style={styles.sectionTitle}>Browse by Category</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesScroll}
            >
              {podCategories.map((category) => (
                <CategoryFilter key={category.id} category={category} />
              ))}
            </ScrollView>
          </View>

          {/* Pods List */}
          <View style={styles.podsSection}>
            <Text style={styles.sectionTitle}>
              {selectedCategory === 'all' ? 'All Pods' : podCategories.find(c => c.id === selectedCategory)?.name + ' Pods'}
            </Text>
            {currentPods.map((pod) => (
              <PodCard key={pod.id} pod={pod} />
            ))}
          </View>
        </ScrollView>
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
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  headerButton: {
    padding: 8,
  },
  summaryContainer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(218, 31, 98, 0.3)',
  },
  summaryInfo: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#DA1F62',
    marginBottom: 4,
  },
  summaryText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: 'white',
  },
  summaryIcon: {
    marginLeft: 15,
  },
  content: {
    flex: 1,
  },
  categoriesSection: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: 'white',
    marginBottom: 15,
    paddingHorizontal: 20,
  },
  categoriesScroll: {
    paddingHorizontal: 20,
    gap: 12,
  },
  categoryCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  categoryGradient: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    minWidth: 80,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  selectedCategory: {
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  categoryIcon: {
    fontSize: 18,
    marginBottom: 4,
  },
  categoryName: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#8A8A8A',
    textAlign: 'center',
  },
  selectedCategoryName: {
    color: 'white',
  },
  podsSection: {
    paddingBottom: 100,
  },
  podCard: {
    marginHorizontal: 20,
    marginBottom: 15,
    borderRadius: 15,
    overflow: 'hidden',
  },
  podGradient: {
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  podHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  podInfo: {
    flex: 1,
    marginRight: 12,
  },
  podName: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: 'white',
    marginBottom: 4,
  },
  joinedPodName: {
    color: 'white',
  },
  podDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#8A8A8A',
    lineHeight: 18,
  },
  podStatus: {
    alignItems: 'flex-end',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 4,
  },
  participantCount: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#8A8A8A',
  },
  participantsSection: {
    marginBottom: 15,
  },
  participantsLabel: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#8A8A8A',
    marginBottom: 8,
  },
  participantsScroll: {
    flexDirection: 'row',
  },
  participantItem: {
    alignItems: 'center',
    marginRight: 12,
    width: 40,
  },
  participantAvatar: {
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  participantEmoji: {
    textAlign: 'center',
  },
  speakingIndicator: {
    position: 'absolute',
    top: -2,
    left: -2,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#00FF88',
  },
  mutedIndicator: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#1a1a2e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  participantName: {
    fontSize: 10,
    fontFamily: 'Inter-Regular',
    color: '#8A8A8A',
    marginTop: 4,
    textAlign: 'center',
  },
  moreParticipants: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  moreText: {
    fontSize: 10,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  joinButton: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  leaveButton: {
    // Additional styles for leave state
  },
  fullButton: {
    opacity: 0.6,
  },
  joinButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    gap: 6,
  },
  joinButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
});

export default VibePodsScreen;

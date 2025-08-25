import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useChiChiState } from '../contexts/ChiChiStateContext';
import { triggerChiChiEvent, ChiChiEventBus } from '../services/ChiChiEventBus';

// Define reaction types
const REACTIONS = {
  happy: { emoji: '😊', color: '#4caf50', duration: 3000 },
  love: { emoji: '❤️', color: '#e91e63', duration: 4000 },
  laugh: { emoji: '😂', color: '#ffeb3b', duration: 3500 },
  wow: { emoji: '😲', color: '#9c27b0', duration: 3000 },
  sad: { emoji: '😢', color: '#2196f3', duration: 4000 },
  angry: { emoji: '😠', color: '#f44336', duration: 2000 },
  fire: { emoji: '🔥', color: '#ff9800', duration: 2500 },
  star: { emoji: '⭐', color: '#ffeb3b', duration: 3000 },
};

const ChiChiTestScreen = ({ navigation }) => {
  const { 
    mood, 
    energy, 
    affinity, 
    level, 
    xp, 
    xpToNextLevel,
    updateMood,
    updateEnergy,
    addXP,
    addAffinity,
    levelUp,
  } = useChiChiState();
  
  const [activeReactions, setActiveReactions] = useState([]);
  const [logs, setLogs] = useState([]);
  const [showLogs, setShowLogs] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Log events for debugging
  useEffect(() => {
    const logEvent = (event) => {
      console.log('Chi-Chi event:', event);
      setLogs(prev => [
        `[${new Date().toLocaleTimeString()}] ${event.type}: ${JSON.stringify(event.data)}`,
        ...prev.slice(0, 49) // Keep last 50 logs
      ]);
    };

    // Subscribe to Chi-Chi events
    const eventSubscription = ChiChiEventBus.addListener('chiChiEvent', logEvent);
    
    // Initial log
    setLogs(prev => [
      `[${new Date().toLocaleTimeString()}] Chi-Chi Test Screen Loaded`,
      ...prev
    ]);

    return () => {
      eventSubscription.remove();
    };
  }, []);

  // Handle Chi-Chi reactions
  useEffect(() => {
    const handleReaction = (reaction) => {
      const reactionConfig = REACTIONS[reaction.type];
      if (reactionConfig) {
        const id = Date.now().toString();
        setActiveReactions(prev => [...prev, { id, ...reactionConfig }]);
        
        // Remove reaction after duration
        setTimeout(() => {
          setActiveReactions(prev => prev.filter(r => r.id !== id));
        }, reactionConfig.duration);
      }
    };

    const reactionSubscription = ChiChiEventBus.addListener('chiChiReaction', handleReaction);
    return () => reactionSubscription.remove();
  }, []);

  // Trigger a reaction
  const triggerReaction = (reactionType) => {
    const reaction = REACTIONS[reactionType];
    if (reaction) {
      const id = Date.now().toString();
      setActiveReactions(prev => [...prev, { id, ...reaction }]);
      
      // Remove reaction after duration
      setTimeout(() => {
        setActiveReactions(prev => prev.filter(r => r.id !== id));
      }, reaction.duration);
    }
  };

  // Handle event trigger with type safety
  const handleTriggerEvent = (eventType) => {
    const eventData = {
      test: true,
      timestamp: new Date().toISOString(),
    };

    // Add event-specific data
    switch (eventType) {
      case 'message':
        eventData.content = 'Hello Chi-Chi! 👋';
        eventData.sender = 'tester';
        addAffinity(1);
        break;
      case 'gift':
        eventData.giftId = 'gem';
        eventData.amount = 10;
        addAffinity(5);
        break;
      case 'music':
        eventData.track = 'Test Track';
        eventData.artist = 'Test Artist';
        addAffinity(2);
        break;
      case 'profile':
        eventData.viewerId = 'test-user';
        addAffinity(1);
        break;
      case 'secret':
        eventData.secretId = 'test-secret';
        eventData.rarity = 'rare';
        addAffinity(10);
        break;
      default:
        console.warn('Unknown event type:', eventType);
        return;
    }

    // Log the event
    setLogs(prev => [
      `[${new Date().toLocaleTimeString()}] Event: ${eventType}`,
      ...prev.slice(0, 49)
    ]);

    // Trigger the event
    triggerChiChiEvent(eventType, eventData);
  };

  // Render a single reaction
  const renderReaction = (reaction) => {
    const position = {
      left: `${Math.random() * 80 + 10}%`,
      bottom: `${Math.random() * 30 + 20}%`,
    };

    return (
      <Animated.View
        key={reaction.id}
        style={[
          styles.reaction,
          {
            backgroundColor: `${reaction.color}33`,
            left: position.left,
            bottom: position.bottom,
            transform: [
              { translateY: -100 },
              { scale: 1.5 },
            ],
          },
        ]}
      >
        <Text style={styles.reactionEmoji}>{reaction.emoji}</Text>
      </Animated.View>
    );
  };

  // Quick actions
  const quickActions = [
    { label: '+10 Energy', action: () => updateEnergy(10) },
    { label: '-10 Energy', action: () => updateEnergy(-10) },
    { label: '+50 XP', action: () => addXP(50) },
    { 
      label: 'Random Mood', 
      action: () => {
        const moods = Object.keys(REACTIONS);
        const randomMood = moods[Math.floor(Math.random() * moods.length)];
        updateMood(randomMood);
        triggerReaction(randomMood);
      }
    },
    { label: 'Level Up', action: () => levelUp() },
    { label: 'Max Energy', action: () => updateEnergy(100 - energy) },
    { label: 'Min Energy', action: () => updateEnergy(-energy) },
    { label: 'Max XP', action: () => addXP(xpToNextLevel) },
  ];

  // Mood options with all available moods
  const moods = [
    { id: 'happy', label: '😊 Happy', color: '#4caf50' },
    { id: 'hype', label: '🔥 Hype', color: '#ff4081' },
    { id: 'shy', label: '😳 Shy', color: '#2196f3' },
    { id: 'salty', label: '😤 Salty', color: '#ff9800' },
    { id: 'tired', label: '😴 Tired', color: '#9e9e9e' },
    { id: 'neutral', label: '😐 Neutral', color: '#607d8b' },
    { id: 'love', label: '❤️ Love', color: '#e91e63' },
    { id: 'laugh', label: '😂 Laugh', color: '#ffeb3b' },
    { id: 'wow', label: '😲 Wow', color: '#9c27b0' },
    { id: 'sad', label: '😢 Sad', color: '#2196f3' },
    { id: 'angry', label: '😠 Angry', color: '#f44336' },
    { id: 'fire', label: '🔥 Fire', color: '#ff9800' },
    { id: 'star', label: '⭐ Star', color: '#ffeb3b' },
  ];

  // Event types for testing with cooldown indicators
  const eventTypes = [
    { 
      id: 'message', 
      label: '💬 Message',
      description: 'Simulate receiving a message',
      cooldown: 30,
    },
    { 
      id: 'gift', 
      label: '🎁 Gift',
      description: 'Simulate receiving a gift',
      cooldown: 60,
    },
    { 
      id: 'music', 
      label: '🎵 Music',
      description: 'Simulate playing music',
      cooldown: 45,
    },
    { 
      id: 'profile', 
      label: '👤 Profile View',
      description: 'Simulate profile view',
      cooldown: 300,
    },
    { 
      id: 'secret', 
      label: '🔒 Secret',
      description: 'Simulate finding a secret',
      cooldown: 1800,
    },
  ];
  
  // Energy adjustment presets
  const energyPresets = [
    { label: '+5', value: 5 },
    { label: '+10', value: 10 },
    { label: '+25', value: 25 },
    { label: 'MAX', value: 100 },
    { label: '-5', value: -5 },
    { label: '-10', value: -10 },
    { label: 'MIN', value: -100 },
  ];
  
  // XP adjustment presets
  const xpPresets = [
    { label: '+10', value: 10 },
    { label: '+50', value: 50 },
    { label: '+100', value: 100 },
    { label: 'Level Up', value: xpToNextLevel },
  ];

  return (
    <LinearGradient
      colors={['#0f0c29', '#302b63', '#24243e']}
      style={styles.container}
    >
      {/* Reaction Layer */}
      <View style={styles.reactionLayer}>
        {activeReactions.map(renderReaction)}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Status Display */}
        <View style={styles.statusContainer}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Chi-Chi Status</Text>
            <TouchableOpacity 
              style={styles.logsButton}
              onPress={() => setShowLogs(!showLogs)}
            >
              <Text style={styles.logsButtonText}>
                {showLogs ? 'Hide Logs' : 'Show Logs'}
              </Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.statusGrid}>
            <View style={styles.statusItem}>
              <Text style={styles.statusLabel}>Mood</Text>
              <View style={[styles.moodIndicator, { backgroundColor: moods.find(m => m.id === mood)?.color || '#607d8b' }]}>
                <Text style={styles.moodText}>
                  {moods.find(m => m.id === mood)?.label || 'Neutral'}
                </Text>
              </View>
            </View>
            
            <View style={styles.statusItem}>
              <Text style={styles.statusLabel}>Energy</Text>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill, 
                    { 
                      width: `${energy}%`,
                      backgroundColor: energy > 70 ? '#4caf50' : energy > 30 ? '#ff9800' : '#f44336'
                    }
                  ]} 
                />
                <Text style={styles.progressText}>{energy}%</Text>
              </View>
            </View>
            
            <View style={styles.statusItem}>
              <Text style={styles.statusLabel}>Affinity</Text>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill, 
                    { 
                      width: `${Math.min(affinity, 100)}%`,
                      backgroundColor: '#8a2be2'
                    }
                  ]} 
                />
                <Text style={styles.progressText}>{affinity}%</Text>
              </View>
            </View>
            
            <View style={styles.statusItem}>
              <Text style={styles.statusLabel}>Level {level}</Text>
              <View style={styles.xpContainer}>
                <Text style={styles.xpText}>{xp}/{xpToNextLevel} XP</Text>
                <View style={styles.xpBar}>
                  <View 
                    style={[
                      styles.xpFill, 
                      { width: `${(xp / xpToNextLevel) * 100}%` }
                    ]} 
                  />
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionGrid}>
            {quickActions.map((action, index) => (
              <TouchableOpacity
                key={index}
                style={styles.actionButton}
                onPress={action.action}
                activeOpacity={0.7}
              >
                <Text style={styles.actionButtonText}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Mood Controls */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Set Mood</Text>
          <View style={styles.moodGrid}>
            {moods.map((moodItem) => (
              <TouchableOpacity
                key={moodItem.id}
                style={[
                  styles.moodButton,
                  mood === moodItem.id && styles.moodButtonActive,
                  { borderColor: moodItem.color }
                ]}
                onPress={() => {
                  updateMood(moodItem.id);
                  triggerReaction(moodItem.id);
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.moodButtonText, { color: moodItem.color }]}>
                  {moodItem.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Event Triggers */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trigger Events</Text>
          <View style={styles.eventGrid}>
            {eventTypes.map((event) => (
              <TouchableOpacity
                key={event.id}
                style={styles.eventButton}
                onPress={() => handleTriggerEvent(event.id)}
                activeOpacity={0.7}
              >
                <Text style={styles.eventButtonText}>{event.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Energy Control */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Energy Control</Text>
          <View style={styles.energyControls}>
            <TouchableOpacity 
              style={[styles.energyButton, styles.energyButtonMinus]}
              onPress={() => updateEnergy(-10)}
              disabled={energy <= 0}
            >
              <Ionicons name="remove" size={24} color="#fff" />
            </TouchableOpacity>
            
            <View style={styles.energyDisplay}>
              <Text style={styles.energyText}>{energy}%</Text>
            </View>
            
            <TouchableOpacity 
              style={[styles.energyButton, styles.energyButtonPlus]}
              onPress={() => updateEnergy(10)}
              disabled={energy >= 100}
            >
              <Ionicons name="add" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* XP Control */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>XP Control</Text>
          <View style={styles.xpControls}>
            <TouchableOpacity 
              style={styles.xpButton}
              onPress={() => addXP(10)}
              activeOpacity={0.7}
            >
              <Text style={styles.xpButtonText}>+10 XP</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.xpButton}
              onPress={() => addXP(50)}
              activeOpacity={0.7}
            >
              <Text style={styles.xpButtonText}>+50 XP</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.xpButton}
              onPress={() => addXP(100)}
              activeOpacity={0.7}
            >
              <Text style={styles.xpButtonText}>+100 XP</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Debug Logs */}
        {showLogs && (
          <View style={styles.logsContainer}>
            <Text style={styles.logsTitle}>Event Logs</Text>
            <ScrollView style={styles.logsScroll}>
              {logs.map((log, index) => (
                <Text key={index} style={styles.logEntry}>
                  {log}
                </Text>
              ))}
              {logs.length === 0 && (
                <Text style={styles.noLogs}>No events logged yet</Text>
              )}
            </ScrollView>
    xpToNextLevel,
    level,
    quickActions,
    moods,
    eventTypes,
    updateMood,
    updateEnergy,
    addXP,
    addAffinity,
    levelUp,
  } = useChiChiState();

  const [activeReactions, setActiveReactions] = useState([]);
  const [logs, setLogs] = useState([]);
  const [showLogs, setShowLogs] = useState(false);

  // Log events for debugging
  useEffect(() => {
    const logEvent = (event) => {
      setLogs(prev => [
        `[${new Date().toLocaleTimeString()}] ${event.type}: ${JSON.stringify(event.data)}`,
        ...prev.slice(0, 49) // Keep last 50 logs
      ]);
    };

    // Listen to all events
    eventBus.on('*', logEvent);
    
    // Listen to specific events
    const events = Object.values(EVENT_TYPES);
    events.forEach(type => {
      eventBus.on(type, logEvent);
    });

    return () => {
      eventBus.off('*', logEvent);
      events.forEach(type => {
        eventBus.off(type, logEvent);
      });
    };
  }, []);

  // Handle reaction completion
  const handleReaction = (reactionType) => {
    const reaction = triggerReaction(reactionType);
    if (reaction) {
      setActiveReactions(prev => [...prev, reaction]);
      
      // Remove reaction after it's done
      setTimeout(() => {
        setActiveReactions(prev => prev.filter(r => r.id !== reaction.id));
      }, reaction.duration);
    }
  };


  return (
    <LinearGradient
      colors={['#0f0c29', '#302b63', '#24243e']}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Status Display */}
        <View style={styles.statusContainer}>
          <Text style={styles.sectionTitle}>Chi-Chi Status</Text>
          
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Mood:</Text>
            <View style={[styles.moodIndicator, { backgroundColor: moods.find(m => m.id === mood)?.color || '#607d8b' }]}>
              <Text style={styles.moodText}>
                {moods.find(m => m.id === mood)?.label || 'Neutral'}
              </Text>
            </View>
          </View>
          
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Energy:</Text>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { 
                    width: `${energy}%`,
                    backgroundColor: energy > 70 ? '#4caf50' : energy > 30 ? '#ff9800' : '#f44336'
                  }
                ]} 
              />
              <Text style={styles.progressText}>{energy}%</Text>
            </View>
          </View>
          
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Affinity:</Text>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { 
                    width: `${affinity}%`,
                    backgroundColor: '#8a2be2'
                  }
                ]} 
              />
              <Text style={styles.progressText}>{affinity}%</Text>
            </View>
          </View>
          
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Level:</Text>
            <Text style={styles.statusValue}>{level}</Text>
            <Text style={[styles.statusLabel, { marginLeft: 20 }]}>XP:</Text>
            <Text style={styles.statusValue}>{xp}/{xpToNextLevel}</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActions}>
            {quickActions.map((action, index) => (
              <TouchableOpacity
                key={index}
                style={styles.actionButton}
                onPress={action.action}
              >
                <Text style={styles.actionButtonText}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Energy Controls */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Energy Controls</Text>
          <View style={styles.presetContainer}>
            {energyPresets.map((preset, index) => (
              <TouchableOpacity
                key={`energy-${index}`}
                style={[
                  styles.presetButton,
                  preset.value < 0 ? styles.negativeButton : {}
                ]}
                onPress={() => updateEnergy(preset.value)}
              >
                <Text style={styles.presetButtonText}>
                  {preset.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* XP Controls */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>XP Controls</Text>
          <View style={styles.presetContainer}>
            {xpPresets.map((preset, index) => (
              <TouchableOpacity
                key={`xp-${index}`}
                style={styles.presetButton}
                onPress={() => addXP(preset.value)}
              >
                <Text style={styles.presetButtonText}>
                  {preset.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Set Mood */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Set Mood</Text>
          <View style={styles.moodGrid}>
            {moods.map((moodItem) => (
              <TouchableOpacity
                key={moodItem.id}
                style={[
                  styles.moodButton,
                  mood === moodItem.id && styles.moodButtonActive,
                  { borderColor: moodItem.color }
                ]}
                onPress={() => updateMood(moodItem.id)}
              >
                <Text style={[styles.moodButtonText, { color: moodItem.color }]}>
                  {moodItem.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Trigger Events */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trigger Events</Text>
          <View style={styles.eventGrid}>
            {eventTypes.map((event) => (
              <View key={event.id} style={styles.eventButtonContainer}>
                <TouchableOpacity
                  style={styles.eventButton}
                  onPress={() => handleTriggerEvent(event.id)}
                >
                  <Text style={styles.eventButtonText}>{event.label}</Text>
                </TouchableOpacity>
                <Text style={styles.eventCooldown}>
                  {event.cooldown}s cooldown
                </Text>
                <Text style={styles.eventDescription}>
                  {event.description}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Energy Control */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Energy Control</Text>
          <View style={styles.energyControls}>
            <TouchableOpacity 
              style={[styles.energyButton, styles.energyButtonMinus]}
              onPress={() => updateEnergy(-10)}
            >
              <Ionicons name="remove" size={24} color="#fff" />
            </TouchableOpacity>
            
            <View style={styles.energyDisplay}>
              <Text style={styles.energyText}>{energy}%</Text>
            </View>
            
            <TouchableOpacity 
              style={[styles.energyButton, styles.energyButtonPlus]}
              onPress={() => updateEnergy(10)}
              disabled={energy >= 100}
            >
              <Ionicons name="add" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* XP Control */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>XP Control</Text>
          <View style={styles.xpControls}>
            <TouchableOpacity 
              style={styles.xpButton}
              onPress={() => addXP(10)}
            >
              <Text style={styles.xpButtonText}>+10 XP</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.xpButton}
              onPress={() => addXP(50)}
            >
              <Text style={styles.xpButtonText}>+50 XP</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.xpButton}
              onPress={() => addXP(100)}
            >
              <Text style={styles.xpButtonText}>+100 XP</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Debug Logs */}
        {showLogs && (
          <View style={styles.logsContainer}>
            <Text style={styles.logsTitle}>Event Logs</Text>
            <ScrollView style={styles.logsScroll}>
              {logs.map((log, index) => (
                <Text key={index} style={styles.logEntry}>
                  {log}
                </Text>
              ))}
              {logs.length === 0 && (
                <Text style={styles.noLogs}>No events logged yet</Text>
              )}
            </ScrollView>
          </View>
        )}
      </ScrollView>
    </LinearGradient>
  );

  const styles = StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollContainer: {
      padding: 16,
      paddingBottom: 32,
    },
    statusContainer: {
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderRadius: 12,
      padding: 16,
      marginBottom: 16,
    },
    section: {
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderRadius: 12,
      padding: 16,
      marginBottom: 16,
    },
    sectionTitle: {
      color: '#fff',
      fontSize: 18,
      fontFamily: 'Inter-Bold',
      marginBottom: 12,
    },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    statusLabel: {
      color: '#b0b0b0',
      fontFamily: 'Inter-Medium',
      width: 80,
    },
    statusValue: {
      color: '#fff',
      fontFamily: 'Inter-Bold',
      fontSize: 16,
    },
    moodIndicator: {
      paddingVertical: 4,
      paddingHorizontal: 12,
      borderRadius: 12,
      minWidth: 100,
    },
    moodText: {
      color: '#fff',
      fontFamily: 'Inter-Bold',
      textAlign: 'center',
    },
    progressBar: {
      flex: 1,
      height: 20,
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderRadius: 10,
      overflow: 'hidden',
      flexDirection: 'row',
      alignItems: 'center',
    },
    progressFill: {
      height: '100%',
      borderRadius: 10,
    },
    progressText: {
      position: 'absolute',
      width: '100%',
      textAlign: 'center',
      color: '#fff',
      fontFamily: 'Inter-Bold',
      fontSize: 12,
    },
    actionGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      marginHorizontal: -4,
    },
    actionButton: {
      backgroundColor: 'rgba(138, 43, 226, 0.2)',
      borderWidth: 1,
      borderColor: 'rgba(138, 43, 226, 0.5)',
      borderRadius: 8,
      padding: 12,
      margin: 4,
      flex: 1,
      minWidth: '48%',
      alignItems: 'center',
    },
    actionButtonText: {
      color: '#fff',
      fontFamily: 'Inter-Medium',
    },
    moodGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginHorizontal: -4,
    },
    moodButton: {
      borderWidth: 1,
      borderRadius: 20,
      paddingVertical: 8,
      paddingHorizontal: 16,
      margin: 4,
      borderColor: '#444',
    },
    moodButtonActive: {
      borderWidth: 2,
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    moodButtonText: {
      fontFamily: 'Inter-Medium',
      fontSize: 14,
    },
    eventGrid: {
      marginHorizontal: -4,
    },
    eventButton: {
      backgroundColor: 'rgba(76, 175, 80, 0.2)',
      borderWidth: 1,
      borderColor: 'rgba(76, 175, 80, 0.5)',
      borderRadius: 8,
      padding: 12,
      margin: 4,
    },
    eventButtonText: {
      color: '#fff',
      fontFamily: 'Inter-Medium',
      textAlign: 'center',
    },
    energyControls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
    },
    energyButton: {
      width: 50,
      height: 50,
      borderRadius: 25,
      justifyContent: 'center',
      alignItems: 'center',
    },
    energyButtonPlus: {
      backgroundColor: '#4caf50',
    },
    energyButtonMinus: {
      backgroundColor: '#f44336',
    },
    energyDisplay: {
      width: 100,
      alignItems: 'center',
      marginHorizontal: 16,
    },
    energyText: {
      color: '#fff',
      fontFamily: 'Inter-Bold',
      fontSize: 20,
    },
    xpControls: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 8,
    },
    xpButton: {
      backgroundColor: 'rgba(138, 43, 226, 0.2)',
      borderWidth: 1,
      borderColor: 'rgba(138, 43, 226, 0.5)',
      borderRadius: 8,
      padding: 12,
      flex: 1,
      marginHorizontal: 4,
      alignItems: 'center',
    },
    xpButtonText: {
      color: '#fff',
      fontFamily: 'Inter-Medium',
    },
    quickActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      marginTop: 10,
    },
    presetContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      marginTop: 10,
    },
    presetButton: {
      backgroundColor: 'rgba(138, 43, 226, 0.2)',
      padding: 8,
      borderRadius: 6,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'rgba(138, 43, 226, 0.5)',
      margin: 3,
      minWidth: '22%',
    },
    presetButtonText: {
      color: '#fff',
      fontFamily: 'Inter-Medium',
      fontSize: 12,
    },
    negativeButton: {
      backgroundColor: 'rgba(244, 67, 54, 0.2)',
      borderColor: 'rgba(244, 67, 54, 0.5)',
    },
    eventButtonContainer: {
      flex: 1,
      minWidth: '45%',
      margin: 5,
      backgroundColor: 'rgba(30, 30, 60, 0.6)',
      borderRadius: 10,
      padding: 10,
      borderWidth: 1,
      borderColor: 'rgba(138, 43, 226, 0.3)',
    },
    eventButton: {
      backgroundColor: 'rgba(138, 43, 226, 0.2)',
      padding: 12,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'rgba(138, 43, 226, 0.5)',
      marginBottom: 5,
    },
    eventCooldown: {
      fontSize: 10,
      color: '#aaa',
      textAlign: 'center',
      marginTop: 2,
      fontFamily: 'Inter-Regular',
    },
    eventDescription: {
      fontSize: 11,
      color: '#ddd',
      textAlign: 'center',
      marginTop: 4,
      fontFamily: 'Inter-Light',
    },
  });

  return (
    <LinearGradient
      colors={['#0f0c29', '#302b63', '#24243e']}
      style={styles.container}
    >
      {renderedJSX}
    </LinearGradient>
  );
};

    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  moodButton: {
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    margin: 4,
    borderColor: '#444',
  },
  moodButtonActive: {
    borderWidth: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  moodButtonText: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
  },
  eventGrid: {
    marginHorizontal: -4,
  },
  eventButton: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.5)',
    borderRadius: 8,
    padding: 12,
    margin: 4,
  },
  eventButtonText: {
    color: '#fff',
    fontFamily: 'Inter-Medium',
    textAlign: 'center',
  },
  energyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  energyButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  energyButtonPlus: {
    backgroundColor: '#4caf50',
  },
  energyButtonMinus: {
    backgroundColor: '#f44336',
  },
  energyDisplay: {
    width: 100,
    alignItems: 'center',
    marginHorizontal: 16,
  },
  energyText: {
    color: '#fff',
    fontFamily: 'Inter-Bold',
    fontSize: 20,
  },
  xpControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  xpButton: {
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(138, 43, 226, 0.5)',
    borderRadius: 8,
    padding: 12,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  xpButtonText: {
    color: '#fff',
    fontFamily: 'Inter-Medium',
  },
});

export default ChiChiTestScreen;

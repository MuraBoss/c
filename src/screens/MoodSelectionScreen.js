import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ImageBackground, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const moodData = [
  { id: 'happy', name: 'Happy', emoji: '😊', color: '#FFD700' },
  { id: 'energetic', name: 'Energetic', emoji: '⚡', color: '#FF6B6B' },
  { id: 'chill', name: 'Chill', emoji: '🌿', color: '#4CAF50' },
  { id: 'focused', name: 'Focused', emoji: '🎯', color: '#2196F3' },
  { id: 'relaxed', name: 'Relaxed', emoji: '🌊', color: '#00BCD4' },
  { id: 'romantic', name: 'Romantic', emoji: '💖', color: '#E91E63' },
  { id: 'adventurous', name: 'Adventurous', emoji: '🌄', color: '#FF9800' },
  { id: 'nostalgic', name: 'Nostalgic', emoji: '🕰️', color: '#9C27B0' },
  { id: 'melancholic', name: 'Melancholic', emoji: '🌧️', color: '#607D8B' },
];

const MoodSelectionScreen = () => {
  const navigation = useNavigation();
  const [selectedMood, setSelectedMood] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleMoodSelect = (mood) => {
    setSelectedMood(mood);
    // Simulate loading
    setIsLoading(true);
    
    // Navigate to ResonanceRadio with the selected mood after a short delay
    setTimeout(() => {
      navigation.navigate('ResonanceRadio', { selectedMood: mood });
      setIsLoading(false);
    }, 800);
  };

  const renderMoodItem = ({ item }) => (
    <TouchableOpacity 
      onPress={() => handleMoodSelect(item)}
      style={[styles.moodItem, { backgroundColor: `${item.color}20` }]}
      activeOpacity={0.7}
    >
      <View style={styles.moodContent}>
        <Text style={[styles.moodEmoji, { color: item.color }]}>{item.emoji}</Text>
        <Text style={styles.moodName}>{item.name}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <LinearGradient
      colors={['#0f0c29', '#302b63', '#24243e']}
      style={styles.container}
    >
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()} 
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Select Your Mood</Text>
        <View style={{ width: 40 }} />
      </View>

      <Text style={styles.subtitle}>How are you feeling today?</Text>
      
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Ionicons name="musical-notes" size={50} color="#fff" style={styles.loadingIcon} />
          <Text style={styles.loadingText}>Tuning the perfect vibe for you...</Text>
        </View>
      ) : (
        <FlatList
          data={moodData}
          renderItem={renderMoodItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.moodList}
          showsVerticalScrollIndicator={false}
        />
      )}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    fontFamily: 'Inter-Bold',
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginBottom: 32,
    fontFamily: 'Inter-Medium',
  },
  moodList: {
    paddingBottom: 100,
  },
  moodItem: {
    flex: 1,
    margin: 8,
    borderRadius: 20,
    aspectRatio: 1,
    maxWidth: (width - 64) / 2,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    overflow: 'hidden',
  },
  moodContent: {
    alignItems: 'center',
    padding: 16,
  },
  moodEmoji: {
    fontSize: 40,
    marginBottom: 12,
  },
  moodName: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingIcon: {
    marginBottom: 20,
    opacity: 0.8,
  },
  loadingText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    marginTop: 16,
  },
});

export default MoodSelectionScreen;

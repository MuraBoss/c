import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Common emojis for quick access
const EMOJI_CATEGORIES = {
  'Smileys & People': ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇'],
  'Hearts': ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '💔', '❣️', '💕'],
  'Hand Gestures': ['👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '👊', '✊', '🤛'],
  'Animals & Nature': ['🐶', '🐱', '🐭', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁'],
  'Food & Drink': ['🍎', '🍕', '🍔', '🍟', '🍦', '🍩', '🍪', '🍫', '🍿', '☕'],
  'Activities': ['⚽', '🏀', '🏈', '⚾', '🎾', '🎯', '🎮', '🎲', '🎨', '🎭']
};

const EmojiPicker = ({ onEmojiSelected, onClose }) => {
  const [activeCategory, setActiveCategory] = useState('Smileys & People');
  
  const renderEmojiItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.emojiItem}
      onPress={() => onEmojiSelected(item)}
    >
      <Text style={styles.emoji}>{item}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Emoji</Text>
        <TouchableOpacity onPress={onClose}>
          <Ionicons name="close" size={24} color="#8A2BE2" />
        </TouchableOpacity>
      </View>
      
      <View style={styles.categories}>
        {Object.keys(EMOJI_CATEGORIES).map(category => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryButton,
              activeCategory === category && styles.activeCategory
            ]}
            onPress={() => setActiveCategory(category)}
          >
            <Text style={styles.categoryText}>{category.split(' ')[0]}</Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <FlatList
        data={EMOJI_CATEGORIES[activeCategory]}
        renderItem={renderEmojiItem}
        keyExtractor={(item, index) => index.toString()}
        numColumns={8}
        contentContainerStyle={styles.emojiGrid}
        keyboardShouldPersistTaps="always"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    height: 300,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Inter_600SemiBold',
  },
  categories: {
    flexDirection: 'row',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    paddingBottom: 8,
  },
  categoryButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginRight: 8,
  },
  activeCategory: {
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
  },
  categoryText: {
    color: '#fff',
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  emojiGrid: {
    paddingBottom: 20,
  },
  emojiItem: {
    width: '12.5%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 24,
  },
});

export default EmojiPicker;

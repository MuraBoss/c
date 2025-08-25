import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';

const REACTIONS = [
  { id: 'like', emoji: '👍', name: 'Thumbs up' },
  { id: 'love', emoji: '❤️', name: 'Love' },
  { id: 'laugh', emoji: '😂', name: 'Laugh' },
  { id: 'wow', emoji: '😮', name: 'Wow' },
  { id: 'sad', emoji: '😢', name: 'Sad' },
  { id: 'angry', emoji: '😠', name: 'Angry' },
];

const MessageReactions = ({ message, onReact, showCount = true }) => {
  const { theme } = useTheme();
  const [showPicker, setShowPicker] = useState(false);
  const scaleAnim = React.useRef(new Animated.Value(0)).current;
  const opacityAnim = React.useRef(new Animated.Value(0)).current;

  const toggleReactionPicker = useCallback(() => {
    if (showPicker) {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start(() => setShowPicker(false));
    } else {
      setShowPicker(true);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 100,
          friction: 10,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showPicker, scaleAnim, opacityAnim]);

  const handleReaction = useCallback((reaction) => {
    onReact(message.id, reaction);
    toggleReactionPicker();
  }, [message.id, onReact, toggleReactionPicker]);

  const userReaction = message.reactions?.[0]?.userId === 'current-user' ? message.reactions[0] : null;
  const reactionCount = message.reactions?.length || 0;

  if (reactionCount === 0 && !showPicker) return null;

  return (
    <View style={styles.container}>
      {showPicker && (
        <Animated.View 
          style={[
            styles.picker,
            {
              backgroundColor: theme.colors.surface,
              transform: [{ scale: scaleAnim }],
              opacity: opacityAnim,
              ...theme.shadows.md,
            },
          ]}
        >
          {REACTIONS.map((reaction) => (
            <TouchableOpacity
              key={reaction.id}
              style={[
                styles.reactionButton,
                userReaction?.reaction === reaction.id && {
                  backgroundColor: theme.colors.reactionActive,
                },
              ]}
              onPress={() => handleReaction(reaction.id)}
              activeOpacity={0.7}
            >
              <Text style={styles.reactionEmoji}>{reaction.emoji}</Text>
            </TouchableOpacity>
          ))}
        </Animated.View>
      )}

      <TouchableOpacity
        style={[
          styles.reactionBubble,
          {
            backgroundColor: userReaction 
              ? theme.colors.reactionActive 
              : theme.colors.reactionBackground,
            borderColor: userReaction 
              ? theme.colors.primary 
              : 'transparent',
          },
        ]}
        onPress={toggleReactionPicker}
        onLongPress={() => onReact(message.id, null)} // Remove reaction on long press
        activeOpacity={0.8}
      >
        {userReaction ? (
          <Text style={styles.reactionText}>
            {REACTIONS.find(r => r.id === userReaction.reaction)?.emoji}
          </Text>
        ) : (
          <Ionicons 
            name="add" 
            size={16} 
            color={theme.colors.primary} 
          />
        )}
        
        {showCount && reactionCount > 0 && (
          <Text 
            style={[
              styles.reactionCount,
              { color: userReaction ? theme.colors.primary : theme.colors.textSecondary },
            ]}
          >
            {reactionCount}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  picker: {
    position: 'absolute',
    bottom: '100%',
    left: 0,
    flexDirection: 'row',
    borderRadius: 20,
    padding: 4,
    marginBottom: 8,
    transformOrigin: 'bottom left',
  },
  reactionButton: {
    padding: 6,
    borderRadius: 16,
    marginHorizontal: 2,
  },
  reactionEmoji: {
    fontSize: 20,
  },
  reactionBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  reactionText: {
    fontSize: 14,
    marginRight: 4,
  },
  reactionCount: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 2,
  },
});

export default React.memo(MessageReactions);

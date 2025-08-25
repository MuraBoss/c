import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated, Platform, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../contexts/ThemeContext';

const MessageActions = ({
  message,
  onReply,
  onEdit,
  onDelete,
  onForward,
  isOwnMessage,
  showActions,
  onClose,
  position = 'left'
}) => {
  const { colors } = useTheme();
  const [actionWidth, setActionWidth] = useState(0);
  const slideAnim = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    if (showActions) {
      Animated.spring(slideAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 10,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [showActions]);

  if (!showActions) return null;

  const translateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [position === 'left' ? -100 : 100, 0],
  });

  const actions = [
    {
      id: 'reply',
      icon: 'arrow-undo',
      label: 'Reply',
      onPress: () => onReply(message),
      color: colors.primary,
    },
    {
      id: 'forward',
      icon: 'arrow-redo',
      label: 'Forward',
      onPress: () => onForward(message),
      color: colors.text,
    },
    ...(isOwnMessage ? [{
      id: 'edit',
      icon: 'pencil',
      label: 'Edit',
      onPress: () => onEdit(message),
      color: colors.warning,
    }] : []),
    {
      id: 'delete',
      icon: isOwnMessage ? 'trash' : 'trash-outline',
      label: isOwnMessage ? 'Delete for me' : 'Delete',
      onPress: () => onDelete(message, isOwnMessage),
      color: colors.danger,
    },
  ];

  return (
    <Animated.View 
      style={[
        styles.container,
        {
          transform: [{ translateX }],
          backgroundColor: colors.background,
          shadowColor: colors.shadow,
        },
        position === 'left' ? styles.leftActions : styles.rightActions
      ]}
      onLayout={(e) => setActionWidth(e.nativeEvent.layout.width)}
    >
      {actions.map((action) => (
        <TouchableOpacity
          key={action.id}
          style={styles.actionButton}
          onPress={() => {
            action.onPress();
            onClose();
          }}
          activeOpacity={0.7}
        >
          <View style={[styles.iconContainer, { backgroundColor: `${action.color}15` }]}>
            <Ionicons name={action.icon} size={20} color={action.color} />
          </View>
          <Text style={[styles.actionText, { color: colors.text }]}>{action.label}</Text>
        </TouchableOpacity>
      ))}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    borderRadius: 20,
    marginVertical: 4,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  leftActions: {
    marginRight: 8,
  },
  rightActions: {
    marginLeft: 8,
  },
  actionButton: {
    alignItems: 'center',
    padding: 8,
    minWidth: 60,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  actionText: {
    fontSize: 10,
    marginTop: 2,
    textAlign: 'center',
  },
});

export default MessageActions;

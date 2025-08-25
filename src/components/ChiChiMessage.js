import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';

const ChiChiMessage = ({ message, isCurrentUser }) => {
  if (!message.isChiChi) return null;

  return (
    <View style={[styles.messageContainer, isCurrentUser ? styles.currentUser : styles.otherUser]}>
      {!isCurrentUser && (
        <Image 
          source={require('../assets/images/chi-chi-avatar.png')} 
          style={styles.avatar}
        />
      )}
      
      <View style={[styles.messageBubble, isCurrentUser ? styles.currentUserBubble : styles.otherUserBubble]}>
        <Text style={styles.displayName}>
          {message.displayName}
          {message.type === 'mirror' && (
            <MaterialIcons 
              name="psychology" 
              size={16} 
              color="#FF6EC4" 
              style={styles.mirrorIcon} 
            />
          )}
        </Text>
        
        <LinearGradient
          colors={isCurrentUser ? ['#6E45E2', '#89D4CF'] : ['#2A2A2A', '#1A1A1A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.gradient}
        >
          <Text style={[styles.messageText, isCurrentUser ? styles.currentUserText : styles.otherUserText]}>
            {message.text}
          </Text>
          
          {message.type === 'mirror' && (
            <View style={styles.mirrorTag}>
              <Text style={styles.mirrorTagText}>Mirror Mode</Text>
            </View>
          )}
        </LinearGradient>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  messageContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 4,
    paddingHorizontal: 12,
  },
  currentUser: {
    justifyContent: 'flex-end',
  },
  otherUser: {
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 8,
    borderWidth: 2,
    borderColor: '#6E45E2',
  },
  messageBubble: {
    maxWidth: '80%',
    borderRadius: 18,
    overflow: 'hidden',
  },
  currentUserBubble: {
    borderTopRightRadius: 4,
  },
  otherUserBubble: {
    borderTopLeftRadius: 4,
  },
  displayName: {
    color: '#A0A0A0',
    fontSize: 12,
    marginBottom: 2,
    marginLeft: 12,
    fontFamily: 'Inter-Medium',
  },
  gradient: {
    padding: 12,
    borderRadius: 18,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    fontFamily: 'Inter-Regular',
  },
  currentUserText: {
    color: '#FFFFFF',
  },
  otherUserText: {
    color: '#E0E0E0',
  },
  mirrorIcon: {
    marginLeft: 4,
  },
  mirrorTag: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(110, 69, 226, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(110, 69, 226, 0.5)',
  },
  mirrorTagText: {
    color: '#B388FF',
    fontSize: 10,
    fontFamily: 'Inter-Bold',
  },
});

export default ChiChiMessage;

import React, { useState, useRef, useCallback } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Image, 
  Pressable,
  Alert,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { useTheme } from '../../../contexts/ThemeContext';
import MessageActions from './MessageActions';
import GiftMessage from './GiftMessage';

const MessageItem = ({
  message,
  isOwnMessage,
  onReply,
  onEdit,
  onDelete,
  onForward,
  onMediaPress,
  onUserPress,
  showAvatar = true,
  showUsername = false,
  previousMessage,
  nextMessage,
}) => {
  const { colors } = useTheme();
  const [showActions, setShowActions] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(message.content || '');
  const actionTimeout = useRef(null);
  
  // Check if message is a gift
  const isGiftMessage = message.type === 'gift';

  // Check if message is part of a consecutive message group
  const isConsecutive = useCallback(() => {
    if (isGiftMessage || !previousMessage) return false;
    
    const timeDiff = Math.abs(
      (message.createdAt?.toDate?.() || new Date(message.createdAt)) - 
      (previousMessage.createdAt?.toDate?.() || new Date(previousMessage.createdAt))
    );
    
    return (
      previousMessage.senderId === message.senderId && 
      timeDiff < 300000 && // 5 minutes in milliseconds
      !previousMessage.isSystemMessage &&
      previousMessage.type !== 'gift'
    );
  }, [message, previousMessage, isGiftMessage]);
  
  // Check if message is the last in a group
  const isLastInGroup = useCallback(() => {
    if (!nextMessage) return true;
    
    const timeDiff = Math.abs(
      (nextMessage.createdAt?.toDate?.() || new Date(nextMessage.createdAt)) - 
      (message.createdAt?.toDate?.() || new Date(message.createdAt))
    );
    
    return (
      nextMessage.senderId !== message.senderId ||
      timeDiff > 300000 || // 5 minutes in milliseconds
      nextMessage.isSystemMessage
    );
  }, [message, nextMessage]);

  const handleLongPress = () => {
    setShowActions(true);
    // Auto-hide after 3 seconds
    if (actionTimeout.current) {
      clearTimeout(actionTimeout.current);
    }
    actionTimeout.current = setTimeout(() => {
      setShowActions(false);
    }, 3000);
  };

  const handleDelete = () => {
    Alert.alert(
      isOwnMessage ? 'Delete Message' : 'Delete for me?',
      isOwnMessage 
        ? 'Do you want to delete this message for everyone or just for you?'
        : 'This will delete the message for you. The other person will still be able to see it.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: isOwnMessage ? 'Delete for me' : 'Delete',
          onPress: () => onDelete(message.id, false),
          style: 'destructive',
        },
        ...(isOwnMessage ? [{
          text: 'Delete for everyone',
          onPress: () => onDelete(message.id, true),
          style: 'destructive',
        }] : []),
      ]
    );
  };

  const handleEdit = () => {
    setEditedContent(message.content);
    setIsEditing(true);
    onEdit(message);
  };

  const handleSaveEdit = () => {
    if (editedContent.trim() && editedContent !== message.content) {
      onEdit(message.id, editedContent);
    }
    setIsEditing(false);
  };

  // Format timestamp
  const messageDate = message.createdAt?.toDate?.() || new Date(message.createdAt || Date.now());
  const timeString = messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  // Render message content based on type
  const renderContent = () => {
    if (isGiftMessage) {
      return (
        <GiftMessage 
          message={message}
          isOwnMessage={isOwnMessage}
        />
      );
    }

    if (message.deletedForEveryone || (message.deletedFor && message.deletedFor[message.senderId])) {
      return (
        <View style={[styles.messageWrapper, isOwnMessage ? styles.currentUserWrapper : styles.otherUserWrapper]}>
          <Text style={[styles.deletedText, { color: colors.textSecondary }]}>
            {isOwnMessage ? 'You deleted this message' : 'This message was deleted'}
          </Text>
        </View>
      );
    }

    // Render media content
    const renderMedia = () => {
      if (!message.media?.length) return null;
      
      return message.media.map((media, index) => (
        <Pressable
          key={media.id || index}
          onPress={() => onMediaPress?.(media, message.media, index)}
          style={styles.mediaContainer}
        >
          {media.type?.startsWith('image/') ? (
            <Image
              source={{ uri: media.uri }}
              style={styles.media}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.fileContainer, { backgroundColor: colors.surface }]}>
              <Ionicons 
                name="document-text-outline" 
                size={32} 
                color={colors.primary} 
                style={styles.fileIcon} 
              />
              <Text 
                style={[styles.fileName, { color: colors.text }]}
                numberOfLines={1}
                ellipsizeMode="middle"
              >
                {media.name || 'File'}
              </Text>
            </View>
          )}
        </Pressable>
      ));
    };

    // Render reply preview
    const renderReply = () => {
      if (!message.replyTo) return null;
      
      // In a real app, you'd fetch the replied message here
      // For now, we'll just show a placeholder
      return (
        <View style={[styles.replyContainer, { borderLeftColor: colors.primary }]}>
          <Text style={[styles.replyUsername, { color: colors.primary }]}>
            Replying to {message.replyToSenderName || 'message'}
          </Text>
          <Text 
            style={[styles.replyText, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {message.replyToContent || 'Message'}
          </Text>
        </View>
      );
    };

    // Render forward info
    const renderForwardInfo = () => {
      if (!message.forwardedBy) return null;
      
      return (
        <View style={styles.forwardedContainer}>
          <Ionicons 
            name="arrow-redo" 
            size={14} 
            color={colors.textSecondary} 
            style={styles.forwardIcon} 
          />
          <Text style={[styles.forwardedText, { color: colors.textSecondary }]}>
            Forwarded
          </Text>
        </View>
      );
    };

    return (
      <View 
        style={[
          styles.messageBubble,
          isOwnMessage 
            ? [styles.ownBubble, { backgroundColor: colors.primary }]
            : [styles.otherBubble, { backgroundColor: colors.surface }],
          showActions && styles.highlightedBubble,
        ]}
      >
        {/* Reply preview */}
        {renderReply()}
        
        {/* Forward info */}
        {renderForwardInfo()}
        
        {/* Message content */}
        {isEditing ? (
          <View style={styles.editContainer}>
            <TextInput
              style={[styles.editInput, { color: colors.text }]}
              value={editedContent}
              onChangeText={setEditedContent}
              autoFocus
              multiline
            />
            <TouchableOpacity 
              onPress={handleSaveEdit}
              style={[styles.saveButton, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="checkmark" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : (
          <Text style={[styles.messageText, isOwnMessage ? styles.ownText : { color: colors.text }]}>
            {message.content}
          </Text>
        )}
        
        {/* Media */}
        {renderMedia()}
        
        {/* Status and time */}
        <View style={styles.messageFooter}>
          <Text 
            style={[
              styles.timeText, 
              isOwnMessage ? styles.ownTimeText : { color: colors.textSecondary }
            ]}
          >
            {timeString}
            {message.isEdited && ' • Edited'}
          </Text>
          
          {isOwnMessage && (
            <View style={styles.statusContainer}>
              {message.status === 'sending' && (
                <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
              )}
              {message.status === 'sent' && (
                <Ionicons name="checkmark-done" size={14} color={colors.textSecondary} />
              )}
              {message.status === 'delivered' && (
                <Ionicons name="checkmark-done" size={14} color={colors.primary} />
              )}
              {message.status === 'read' && (
                <Ionicons name="checkmark-done" size={14} color={colors.primary} />
              )}
              {message.status === 'error' && (
                <Ionicons name="alert-circle" size={14} color={colors.danger} />
              )}
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={[
      styles.container,
      isOwnMessage ? styles.ownMessageContainer : styles.otherMessageContainer,
      isConsecutive() && !isGiftMessage && styles.consecutiveMessage,
      showActions && styles.highlightedMessage,
      isGiftMessage && styles.giftMessageContainer,
    ]}>
      {!isGiftMessage && showAvatar && !isConsecutive() && (
        <Pressable 
          onPress={() => onUserPress?.(message.senderId)}
          style={styles.avatarContainer}
        >
          <Image 
            source={{ uri: message.senderAvatar || 'https://via.placeholder.com/40' }} 
            style={styles.avatar}
          />
        </Pressable>
      )}
      <View style={[
        styles.contentContainer,
        isGiftMessage && styles.giftContentContainer
      ]}>
        {!isGiftMessage && showUsername && !isConsecutive() && (
          <Text style={[styles.username, { color: colors.primary }]}>
            {message.senderName}
          </Text>
        )}
        <Pressable
          onLongPress={isGiftMessage ? null : handleLongPress}
          delayLongPress={300}
          onPress={isGiftMessage ? null : () => setShowActions(false)}
          style={isGiftMessage ? styles.giftPressable : null}
        >
          {renderContent()}
          {message.createdAt && !isGiftMessage && (
            <Text style={[styles.timestamp, { color: colors.textSecondary }]}>
              {formatDistanceToNow(
                message.createdAt?.toDate?.() || new Date(message.createdAt),
                { addSuffix: true }
              )}
            </Text>
          )}
        </Pressable>
        
        {/* Message actions */}
        {showActions && !isGiftMessage && (
          <MessageActions
            isOwnMessage={isOwnMessage}
            onReply={() => {
              onReply?.(message);
              setShowActions(false);
            }}
            onEdit={() => {
              handleEdit();
              setShowActions(false);
            }}
            onDelete={() => {
              handleDelete();
              setShowActions(false);
            }}
            onForward={() => {
              onForward?.(message);
              setShowActions(false);
            }}
            canEdit={!message.deletedForEveryone && isOwnMessage}
            canDelete={isOwnMessage}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  // Gift message specific styles
  giftMessageContainer: {
    width: '100%',
    alignItems: 'center',
    marginVertical: 8,
  },
  giftContentContainer: {
    flex: 1,
    alignItems: 'center',
  },
  giftPressable: {
    width: '100%',
  },
  
  // Regular message styles
  container: {
    flexDirection: 'row',
    marginVertical: 2,
    paddingHorizontal: 12,
  },
  ownContainer: {
    justifyContent: 'flex-end',
  },
  otherContainer: {
    justifyContent: 'flex-start',
  },
  consecutiveMessage: {
    marginTop: -4,
  },
  lastInGroup: {
    marginBottom: 8,
  },
  avatarContainer: {
    marginRight: 8,
    alignSelf: 'flex-end',
    marginBottom: 2,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f0f0',
  },
  messageContent: {
    maxWidth: '80%',
  },
  username: {
    fontSize: 12,
    marginBottom: 2,
    marginLeft: 8,
    fontWeight: '500',
  },
  messageBubble: {
    borderRadius: 18,
    padding: 12,
    borderTopLeftRadius: 4,
  },
  ownBubble: {
    borderTopRightRadius: 4,
    borderTopLeftRadius: 18,
  },
  otherBubble: {
    borderTopRightRadius: 18,
    borderTopLeftRadius: 4,
  },
  highlightedBubble: {
    opacity: 0.9,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  ownText: {
    color: '#fff',
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 4,
  },
  timeText: {
    fontSize: 11,
    marginRight: 4,
  },
  ownTimeText: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  statusContainer: {
    marginLeft: 4,
  },
  mediaContainer: {
    marginTop: 8,
    borderRadius: 12,
    overflow: 'hidden',
  },
  media: {
    width: '100%',
    height: 200,
    borderRadius: 12,
  },
  fileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
  },
  fileIcon: {
    marginRight: 8,
  },
  fileName: {
    flex: 1,
    fontSize: 14,
  },
  replyContainer: {
    paddingLeft: 8,
    borderLeftWidth: 3,
    marginBottom: 8,
    paddingVertical: 4,
  },
  replyUsername: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  replyText: {
    fontSize: 13,
  },
  forwardedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  forwardIcon: {
    marginRight: 4,
  },
  forwardedText: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  editContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editInput: {
    flex: 1,
    fontSize: 16,
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginRight: 8,
  },
  saveButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deletedText: {
    fontSize: 14,
    fontStyle: 'italic',
    padding: 12,
  },
});

export default React.memo(MessageItem);

import React, { useState, useLayoutEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useChat } from '../contexts/EnhancedChatContext';
import { colors, spacing, typography } from '../theme';

const CreateGroupChatScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { selectedContacts = [] } = route.params || {};
  const { createGroupChat } = useChat();
  
  const [groupName, setGroupName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Set up header with create button
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity 
          style={[
            styles.headerButton,
            (!groupName.trim() || isCreating) && styles.headerButtonDisabled
          ]} 
          onPress={handleCreateGroup}
          disabled={!groupName.trim() || isCreating}
        >
          <Text style={styles.headerButtonText}>
            {isCreating ? 'Creating...' : 'Create'}
          </Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, groupName, isCreating, handleCreateGroup]);

  const handleCreateGroup = async () => {
    if (!groupName.trim() || isCreating) return;
    
    try {
      setIsCreating(true);
      const participantIds = selectedContacts.map(contact => contact.id);
      
      const chatId = await createGroupChat({
        name: groupName.trim(),
        participants: participantIds,
      });
      
      if (chatId) {
        navigation.replace('Chat', {
          chatId,
          chatType: 'group',
          chatName: groupName.trim(),
        });
      }
    } catch (error) {
      console.error('Error creating group chat:', error);
      // Show error to user
    } finally {
      setIsCreating(false);
    }
  };

  const removeParticipant = (contactId) => {
    // TODO: Implement remove participant logic
  };

  const renderParticipant = ({ item }) => (
    <View style={styles.participantItem}>
      {item.avatar ? (
        <Image source={{ uri: item.avatar }} style={styles.avatar} />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarText}>
            {item.name.charAt(0).toUpperCase()}
          </Text>
        </View>
      )}
      <Text style={styles.participantName} numberOfLines={1}>
        {item.name}
      </Text>
      <TouchableOpacity 
        style={styles.removeButton}
        onPress={() => removeParticipant(item.id)}
      >
        <Ionicons name="close" size={16} color={colors.error} />
      </TouchableOpacity>
    </View>
  );

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
    >
      <View style={styles.formGroup}>
        <Text style={styles.label}>Group Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter group name"
          placeholderTextColor={colors.textSecondary}
          value={groupName}
          onChangeText={setGroupName}
          maxLength={50}
          autoFocus
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>
          Participants ({selectedContacts.length})
        </Text>
        
        {selectedContacts.length > 0 ? (
          <FlatList
            data={selectedContacts}
            renderItem={renderParticipant}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.participantsList}
          />
        ) : (
          <View style={styles.emptyParticipants}>
            <Ionicons 
              name="people" 
              size={32} 
              color={colors.textSecondary} 
              style={styles.emptyIcon} 
            />
            <Text style={styles.emptyText}>No participants selected</Text>
          </View>
        )}
      </View>

      <View style={styles.formGroup}>
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="add" size={20} color={colors.primary} />
          <Text style={styles.addButtonText}>Add more participants</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.medium,
  },
  formGroup: {
    marginBottom: spacing.large,
  },
  label: {
    ...typography.subtitle2,
    color: colors.textPrimary,
    marginBottom: spacing.small,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.medium,
    color: colors.textPrimary,
    ...typography.body1,
    borderWidth: 1,
    borderColor: colors.border,
  },
  participantsList: {
    paddingVertical: spacing.small,
  },
  participantItem: {
    alignItems: 'center',
    marginRight: spacing.medium,
    width: 80,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: spacing.small,
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primaryContainer,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.small,
  },
  avatarText: {
    ...typography.h6,
    color: colors.onPrimaryContainer,
  },
  participantName: {
    ...typography.caption,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  removeButton: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyParticipants: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.large,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  emptyIcon: {
    opacity: 0.5,
    marginBottom: spacing.small,
  },
  emptyText: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.medium,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    borderStyle: 'dashed',
  },
  addButtonText: {
    ...typography.button,
    color: colors.primary,
    marginLeft: spacing.small,
  },
  headerButton: {
    marginRight: spacing.medium,
  },
  headerButtonText: {
    ...typography.button,
    color: colors.primary,
  },
  headerButtonDisabled: {
    opacity: 0.5,
  },
});

export default CreateGroupChatScreen;

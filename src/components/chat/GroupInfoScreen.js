import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  TextInput,
  Image,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../../contexts/AuthContext';
import { getGroupMembers, addGroupMembers, removeGroupMember, updateGroupInfo } from '../../services/chatService';

const GroupInfoScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();
  
  const [group, setGroup] = useState(route.params?.group || {});
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [groupName, setGroupName] = useState(group.name || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Load group members
  useEffect(() => {
    const loadGroupData = async () => {
      try {
        const groupMembers = await getGroupMembers(group.id);
        setMembers(groupMembers);
      } catch (error) {
        console.error('Error loading group data:', error);
        Alert.alert('Error', 'Failed to load group information');
      } finally {
        setLoading(false);
      }
    };

    if (group.id) {
      loadGroupData();
    }
  }, [group.id]);

  const handleAddMembers = async (selectedUsers) => {
    try {
      await addGroupMembers(group.id, selectedUsers);
      // Refresh members list
      const updatedMembers = await getGroupMembers(group.id);
      setMembers(updatedMembers);
      Alert.alert('Success', 'Members added to the group');
    } catch (error) {
      console.error('Error adding members:', error);
      Alert.alert('Error', 'Failed to add members to the group');
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await removeGroupMember(group.id, memberId);
      // Update members list
      setMembers(members.filter(member => member.id !== memberId));
      Alert.alert('Success', 'Member removed from the group');
    } catch (error) {
      console.error('Error removing member:', error);
      Alert.alert('Error', 'Failed to remove member from the group');
    }
  };

  const handleUpdateGroupName = async () => {
    if (!groupName.trim()) {
      Alert.alert('Error', 'Group name cannot be empty');
      return;
    }

    try {
      await updateGroupInfo(group.id, { name: groupName });
      setGroup({ ...group, name: groupName });
      setEditingName(false);
      Alert.alert('Success', 'Group name updated');
    } catch (error) {
      console.error('Error updating group name:', error);
      Alert.alert('Error', 'Failed to update group name');
    }
  };

  const renderMemberItem = ({ item }) => (
    <View style={styles.memberItem}>
      <View style={styles.memberInfo}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.displayName?.charAt(0) || '?'}
          </Text>
        </View>
        <Text style={styles.memberName}>
          {item.displayName || 'Unknown User'}
          {item.id === group.createdBy && ' (Admin)'}
        </Text>
      </View>
      
      {user.uid === group.createdBy && item.id !== user.uid && (
        <TouchableOpacity 
          style={styles.removeButton}
          onPress={() => handleRemoveMember(item.id)}
        >
          <Ionicons name="close" size={20} color="#ef4444" />
        </TouchableOpacity>
      )}
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.groupImageContainer}>
        <View style={styles.groupImage}>
          <Ionicons name="people" size={48} color="#fff" />
        </View>
        <TouchableOpacity style={styles.editImageButton}>
          <Ionicons name="camera" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.groupNameContainer}>
        {editingName ? (
          <View style={styles.nameInputContainer}>
            <TextInput
              style={styles.nameInput}
              value={groupName}
              onChangeText={setGroupName}
              autoFocus
              onSubmitEditing={handleUpdateGroupName}
            />
            <TouchableOpacity 
              style={styles.saveButton}
              onPress={handleUpdateGroupName}
            >
              <Ionicons name="checkmark" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.nameContainer}>
            <Text style={styles.groupName} numberOfLines={1}>
              {group.name || 'Group Chat'}
            </Text>
            <TouchableOpacity 
              style={styles.editButton}
              onPress={() => setEditingName(true)}
            >
              <Ionicons name="pencil" size={16} color="#8a2be2" />
            </TouchableOpacity>
          </View>
        )}
        <Text style={styles.memberCount}>{members.length} members</Text>
      </View>

      <View style={styles.divider} />

      <TouchableOpacity 
        style={styles.actionButton}
        onPress={() => {
          // Navigate to add members screen
          navigation.navigate('AddMembers', { 
            groupId: group.id,
            onAddMembers: handleAddMembers 
          });
        }}
      >
        <View style={styles.actionIcon}>
          <Ionicons name="person-add" size={20} color="#8a2be2" />
        </View>
        <Text style={styles.actionText}>Add Participants</Text>
      </TouchableOpacity>

      <View style={styles.divider} />
      
      <Text style={styles.sectionTitle}>Participants</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8a2be2" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        renderItem={renderMemberItem}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
      />
      
      <TouchableOpacity 
        style={styles.leaveButton}
        onPress={() => {
          Alert.alert(
            'Leave Group',
            'Are you sure you want to leave this group?',
            [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: 'Leave', 
                style: 'destructive',
                onPress: () => {
                  // Handle leave group
                  navigation.goBack();
                } 
              },
            ]
          );
        }}
      >
        <Text style={styles.leaveButtonText}>Leave Group</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f172a',
  },
  listContent: {
    paddingBottom: 80, // Space for the leave button
  },
  header: {
    alignItems: 'center',
    padding: 16,
  },
  groupImageContainer: {
    marginBottom: 16,
    position: 'relative',
  },
  groupImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#4a1d96',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editImageButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#8a2be2',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#0f172a',
  },
  groupNameContainer: {
    alignItems: 'center',
    marginBottom: 16,
    width: '100%',
  },
  nameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  groupName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    maxWidth: '80%',
  },
  editButton: {
    marginLeft: 8,
    padding: 4,
  },
  nameInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    width: '80%',
  },
  nameInput: {
    flex: 1,
    height: 40,
    backgroundColor: '#1a1a2e',
    color: '#fff',
    borderRadius: 20,
    paddingHorizontal: 16,
    fontSize: 18,
    textAlign: 'center',
    marginRight: 8,
  },
  saveButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#8a2be2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  memberCount: {
    color: '#888',
    fontSize: 14,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    width: '100%',
    marginVertical: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    padding: 12,
    borderRadius: 8,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(138, 43, 226, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  sectionTitle: {
    color: '#8a2be2',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    alignSelf: 'flex-start',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
  },
  memberInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#8a2be2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  memberName: {
    color: '#fff',
    fontSize: 16,
    flex: 1,
  },
  removeButton: {
    padding: 8,
    marginLeft: 8,
  },
  leaveButton: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  leaveButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default GroupInfoScreen;

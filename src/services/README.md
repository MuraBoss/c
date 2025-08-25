# Chat Service

This service provides real-time chat functionality for the chiMMi application, including direct messaging, group chats, and special chat types like Chi-Chi and World chats.

## Features

- **Real-time Messaging**: Send and receive messages in real-time using Firebase Firestore
- **Multiple Message Types**: Support for text, images, videos, voice notes, and documents
- **Typing Indicators**: See when other users are typing
- **Read Receipts**: Know when your messages have been read
- **Message Status**: Track message delivery status (sending, sent, delivered, read)
- **Message Reactions**: Add reactions to messages
- **Message Editing & Deletion**: Edit or delete messages (with appropriate permissions)
- **File Uploads**: Upload files to Firebase Storage with progress tracking
- **Caching**: In-memory caching for better performance
- **Offline Support**: Queue messages when offline and send when connection is restored
- **XP System**: Earn XP for various chat activities

## Architecture

```
src/services/
├── chatService.js        # Main chat service with Firestore integration
├── chatUtils.js          # Utility functions for chat operations
├── constants.js          # Shared constants and configurations
└── README.md             # This file
```

## Setup

1. Make sure Firebase is properly configured in your app
2. Update the Firebase configuration in `config/firebase.js`
3. Import the chat service where needed:

```javascript
import { 
  createChat, 
  sendMessage, 
  subscribeToMessages,
  // ... other exports
} from '../services/chatService';
```

## Usage Examples

### Creating a Chat

```javascript
const { chatId } = await createChat({
  type: 'direct',
  participants: ['user1', 'user2'],
  createdBy: currentUser.uid,
  metadata: {
    // Additional metadata
  }
});
```

### Sending a Message

```javascript
const { messageId } = await sendMessage(chatId, {
  senderId: currentUser.uid,
  senderName: currentUser.displayName,
  content: 'Hello, world!',
  type: 'text'
});
```

### Subscribing to Messages

```javascript
const unsubscribe = subscribeToMessages(chatId, (messages) => {
  // Handle new or updated messages
  setMessages(prevMessages => {
    // Merge with existing messages, avoiding duplicates
    const messageMap = new Map(prevMessages.map(msg => [msg.id, msg]));
    messages.forEach(msg => messageMap.set(msg.id, msg));
    return Array.from(messageMap.values());
  });
});

// Don't forget to unsubscribe when component unmounts
return () => unsubscribe();
```

### Uploading a File

```javascript
const { url } = await uploadFile(
  fileUri,
  'image', // or 'video', 'voice', 'document'
  chatId,
  currentUser.uid,
  (progress) => {
    // Update UI with upload progress
    setUploadProgress(progress);
  }
);
```

## Error Handling

All service methods throw errors that can be caught and handled appropriately:

```javascript
try {
  await sendMessage(chatId, message);
} catch (error) {
  if (error.code === 'permission-denied') {
    // Handle permission error
  } else if (error.code === 'not-found') {
    // Handle not found error
  } else {
    // Handle other errors
    console.error('Error sending message:', error);
  }
}
```

## Performance Considerations

- Messages are paginated to improve performance
- Images and other media are automatically resized and compressed before upload
- Local caching reduces the number of Firestore reads
- Batch writes are used for multiple document updates

## Security Rules

Make sure your Firestore security rules are properly configured to protect chat data. Example rules:

```javascript
match /chats/{chatId} {
  allow read: if request.auth != null && 
    (request.auth.uid in get(/databases/$(database)/documents/chats/$(chatId)).data.participants);
  
  allow write: if // your write conditions
}
```

## Testing

Run the test suite with:

```bash
npm test
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a new Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

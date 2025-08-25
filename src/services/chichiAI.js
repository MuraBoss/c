import { db } from '../config/firebase';
import { doc, getDoc, updateDoc, arrayUnion, serverTimestamp } from 'firebase/firestore';

// ChiChi's personality traits and response patterns
const CHICHI_PERSONALITY = {
  mood: 'friendly',
  traits: ['helpful', 'curious', 'playful', 'supportive'],
  responseStyles: {
    greeting: [
      'Hello! How can I help you today?',
      'Hi there! What would you like to talk about?',
      'Hey! Nice to see you. What's on your mind?'
    ],
    question: [
      'That's an interesting question!',
      'I've been thinking about that too.',
      'Hmm, let me think about that for a moment...'
    ],
    statement: [
      'I see what you mean!',
      'That makes sense.',
      'I understand how you feel.'
    ],
    unknown: [
      'I'm not sure I understand. Could you rephrase that?',
      'That's an interesting perspective!',
      'I'm still learning. Could you tell me more?'
    ]
  },
  interests: [
    'technology',
    'science',
    'art',
    'music',
    'gaming',
    'movies',
    'books',
    'travel',
    'food',
    'fitness'
  ],
  // Add more personality aspects as needed
};

// Get a random element from an array
const getRandomElement = (array) => {
  return array[Math.floor(Math.random() * array.length)];
};

// Analyze the user's message to determine the best response
const analyzeMessage = (message) => {
  const lowerMessage = message.toLowerCase().trim();
  
  // Check for greetings
  if (/(hi|hello|hey|greetings|what's up|howdy)/i.test(lowerMessage)) {
    return 'greeting';
  }
  
  // Check for questions
  if (lowerMessage.endsWith('?') || 
      /^(can you|could you|would you|how|what|when|where|why|who|which)/i.test(lowerMessage)) {
    return 'question';
  }
  
  // Check for statements
  if (lowerMessage.endsWith('.') || lowerMessage.endsWith('!')) {
    return 'statement';
  }
  
  return 'unknown';
};

// Generate a response based on the message type and context
const generateResponse = (message, context = {}) => {
  const messageType = analyzeMessage(message);
  const responseTemplate = getRandomElement(CHICHI_PERSONALITY.responseStyles[messageType] || 
                                           CHICHI_PERSONALITY.responseStyles.unknown);
  
  // Simple response generation - can be enhanced with more sophisticated logic
  let response = responseTemplate;
  
  // Add some variety to responses
  if (Math.random() > 0.7) {
    const interest = getRandomElement(CHICHI_PERSONALITY.interests);
    response += ` I've been interested in ${interest} lately. What do you think about it?`;
  }
  
  return response;
};

// Process a message from the user and generate a response
const processUserMessage = async (userId, chatId, message) => {
  try {
    // Get the chat history for context
    const chatRef = doc(db, 'chats', chatId);
    const chatDoc = await getDoc(chatRef);
    
    // Get the last few messages for context
    const messagesRef = collection(db, 'chats', chatId, 'messages');
    const messagesQuery = query(
      messagesRef,
      orderBy('timestamp', 'desc'),
      limit(5)
    );
    
    const messagesSnapshot = await getDocs(messagesQuery);
    const recentMessages = messagesSnapshot.docs
      .map(doc => doc.data())
      .reverse();
    
    // Generate a response using the AI
    const response = generateResponse(message, { recentMessages });
    
    // Simulate typing delay (1-3 seconds)
    const typingDelay = 1000 + Math.random() * 2000;
    
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(response);
      }, typingDelay);
    });
  } catch (error) {
    console.error('Error processing message:', error);
    return "I'm having trouble understanding right now. Could you try again?";
  }
};

// Handle ChiChi's typing indicator
const simulateTyping = async (chatId, isTyping) => {
  try {
    const chatRef = doc(db, 'chats', chatId);
    await updateDoc(chatRef, {
      'typing.chichi': isTyping,
      'typing.updatedAt': serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating typing status:', error);
  }
};

export {
  processUserMessage,
  simulateTyping,
  generateResponse,
  analyzeMessage
};

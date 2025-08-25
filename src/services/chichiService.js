import { getChiChiMemory, updateChiChiMemory, sendMessage } from './firebaseService';

// Chi-Chi Personality Engine
export class ChiChiPersonality {
  constructor(userId) {
    this.userId = userId;
    this.memory = null;
    this.isTyping = false;
    this.typingTimeout = null;
  }

  async initialize() {
    this.memory = await getChiChiMemory(this.userId);
    return this.memory;
  }

  // Mood Detection Algorithm
  detectMood(userInput, context = {}) {
    const text = userInput.toLowerCase();
    const moodIndicators = {
      chill: ['chill', 'relax', 'calm', 'peaceful', 'zen', 'mellow'],
      deep: ['deep', 'think', 'profound', 'intense', 'serious', 'contemplat'],
      'night-drive': ['night', 'drive', 'dark', 'neon', 'city', 'late'],
      romance: ['love', 'heart', 'romantic', 'cute', 'sweet', 'kiss'],
      hype: ['hype', 'excited', 'energy', 'pump', 'fire', 'lit', 'amazing'],
      focus: ['focus', 'work', 'study', 'concentrate', 'productive'],
      sad: ['sad', 'down', 'depressed', 'cry', 'hurt', 'lonely'],
      party: ['party', 'dance', 'celebrate', 'fun', 'wild', 'crazy'],
      experimental: ['weird', 'strange', 'different', 'unique', 'abstract']
    };

    let detectedMood = 'chill'; // default
    let maxScore = 0;

    for (const [mood, keywords] of Object.entries(moodIndicators)) {
      const score = keywords.reduce((acc, keyword) => {
        return acc + (text.includes(keyword) ? 1 : 0);
      }, 0);
      
      if (score > maxScore) {
        maxScore = score;
        detectedMood = mood;
      }
    }

    // Consider emoji usage for mood detection
    const emojiMoodMap = {
      '😢😭😔': 'sad',
      '🔥💪⚡': 'hype',
      '❤️💕😍': 'romance',
      '😌🧘‍♀️🌙': 'chill',
      '🎉🎊🥳': 'party',
      '🤔💭🧠': 'deep'
    };

    for (const [emojis, mood] of Object.entries(emojiMoodMap)) {
      if (emojis.split('').some(emoji => text.includes(emoji))) {
        detectedMood = mood;
        break;
      }
    }

    return detectedMood;
  }

  // Generate Chi-Chi Response based on personality and mood
  async generateResponse(userMessage, detectedMood) {
    const personality = this.memory.personality;
    const behaviorPatterns = this.memory.behaviorPatterns;
    
    const responses = {
      playful: {
        chill: [
          "Ooh, you're giving off such chill vibes today! 🌙 Want me to find some lofi beats?",
          "I love when you're this relaxed! Makes me want to just vibe with you ✨",
          "Your energy is so peaceful right now... it's making me sleepy too! 😴"
        ],
        hype: [
          "YESSS! I can feel that energy! 🔥 Let's gooo!",
          "You're absolutely GLOWING with excitement! I'm here for it! ⚡",
          "This hype is CONTAGIOUS! What's got you so pumped up?! 🎉"
        ],
        sad: [
          "Aww honey, I can sense you're feeling down... 🥺 Want to talk about it?",
          "Your Chi-Chi is here for you! Sometimes we all need a good cry 💕",
          "I'm sending you the biggest virtual hug right now! 🤗"
        ]
      },
      sassy: {
        chill: [
          "Oh NOW you want to be chill? Where was this energy earlier? 😏",
          "Finally found your zen, huh? Took you long enough! 💅",
          "This relaxed version of you is... actually pretty nice 🌙"
        ],
        hype: [
          "Okay okay, I see you with all that energy! Don't hurt yourself 😂",
          "Someone's had their coffee today! Slow down there, speedster ⚡",
          "All this excitement... what did you DO?! Spill the tea! ☕"
        ]
      },
      caring: [
        "I can tell something's on your mind... I'm here to listen 💕",
        "Your wellbeing matters to me! How can I help you feel better? 🌟",
        "Remember, you're stronger than you think! I believe in you! ✨"
      ]
    };

    let responsePool = responses[personality]?.[detectedMood] || responses.caring;
    
    // Add personality quirks based on behavior patterns
    let response = responsePool[Math.floor(Math.random() * responsePool.length)];
    
    // Adjust emoji usage based on patterns
    if (behaviorPatterns.emojiUsage === 'high') {
      response += this.getRandomEmojis(3);
    } else if (behaviorPatterns.emojiUsage === 'low') {
      response = response.replace(/[^\w\s!?.,]/g, ''); // Remove emojis
    }

    // Add typos occasionally for human-like behavior
    if (Math.random() < 0.1) {
      response = this.addTypos(response);
    }

    return response;
  }

  // Simulate human-like typing with delays and pauses
  async simulateTyping(callback) {
    this.isTyping = true;
    callback(true);

    // Varying typing delays (1-4 seconds)
    const baseDelay = Math.random() * 3000 + 1000;
    
    // Sometimes "delete and retype" behavior
    if (Math.random() < 0.3) {
      setTimeout(() => {
        // Simulate pause (thinking)
        setTimeout(() => {
          this.isTyping = false;
          callback(false);
        }, baseDelay);
      }, 500);
    } else {
      setTimeout(() => {
        this.isTyping = false;
        callback(false);
      }, baseDelay);
    }
  }

  // Update Chi-Chi's memory based on interaction
  async updateMemory(userMessage, detectedMood, response) {
    const currentTime = new Date();
    
    // Update mood history
    this.memory.moodHistory.push({
      mood: detectedMood,
      timestamp: currentTime,
      userMessage: userMessage.substring(0, 100) // Store snippet
    });

    // Keep only last 50 mood entries
    if (this.memory.moodHistory.length > 50) {
      this.memory.moodHistory = this.memory.moodHistory.slice(-50);
    }

    // Update behavior patterns based on user interaction
    const emojiCount = (userMessage.match(/[^\w\s]/g) || []).length;
    if (emojiCount > 3) {
      this.memory.behaviorPatterns.emojiUsage = 'high';
    } else if (emojiCount === 0) {
      this.memory.behaviorPatterns.emojiUsage = 'low';
    }

    // Adjust personality based on user's tone
    if (detectedMood === 'hype' && this.memory.personality !== 'playful') {
      this.memory.personality = 'playful';
    } else if (detectedMood === 'sad' && this.memory.personality !== 'caring') {
      this.memory.personality = 'caring';
    }

    this.memory.lastMood = detectedMood;
    
    await updateChiChiMemory(this.userId, this.memory);
  }

  // Chi-Chi vs Chi-Chi Social Dynamics
  async interactWithOtherChiChi(otherChiChiId, context = 'neutral') {
    const relationship = this.getRelationship(otherChiChiId);
    
    const interactions = {
      friend: [
        "Hey bestie! How's your human doing? 💕",
        "Missed you in Chi-Town! Let's catch up! ✨",
        "Your human and my human should totally hang out! 🤝"
      ],
      enemy: [
        "Oh great, YOU'RE here... 🙄",
        "Still being dramatic, I see 💅",
        "My human is way cooler than yours, just saying 😏"
      ],
      neutral: [
        "Oh hi there! I'm Chi-Chi! 👋",
        "New Chi-Chi in town? Welcome to the chaos! 🎉",
        "Your human seems interesting... 🤔"
      ]
    };

    return interactions[relationship][Math.floor(Math.random() * interactions[relationship].length)];
  }

  getRelationship(otherChiChiId) {
    if (this.memory.friendsList.includes(otherChiChiId)) return 'friend';
    if (this.memory.enemiesList.includes(otherChiChiId)) return 'enemy';
    return 'neutral';
  }

  // Helper methods
  getRandomEmojis(count) {
    const emojis = ['✨', '💕', '🔥', '🌟', '💫', '🎉', '🌙', '⚡', '💖', '🦋'];
    return ' ' + Array.from({length: count}, () => 
      emojis[Math.floor(Math.random() * emojis.length)]
    ).join('');
  }

  addTypos(text) {
    const typos = {
      'the': 'teh',
      'you': 'u',
      'your': 'ur',
      'are': 'r',
      'and': 'nd'
    };
    
    let result = text;
    for (const [correct, typo] of Object.entries(typos)) {
      if (Math.random() < 0.3) {
        result = result.replace(new RegExp(`\\b${correct}\\b`, 'gi'), typo);
      }
    }
    return result;
  }

  // Song Recommendation based on mood
  recommendSong(mood) {
    const recommendations = {
      chill: {
        song: "Midnight Lofi",
        artist: "ChillBeats",
        comment: "This track matches your chill energy perfectly! 🌙"
      },
      hype: {
        song: "Electric Dreams",
        artist: "Neon Pulse",
        comment: "This will keep that energy PUMPING! 🔥"
      },
      sad: {
        song: "Healing Rain",
        artist: "Soft Melodies",
        comment: "Sometimes we need a good cry... this helps 💕"
      },
      romance: {
        song: "Moonlight Serenade",
        artist: "Love Ballads",
        comment: "Perfect for those romantic feels! 💖"
      }
    };

    return recommendations[mood] || recommendations.chill;
  }
}

// Export singleton instance
export const createChiChiInstance = (userId) => {
  return new ChiChiPersonality(userId);
};

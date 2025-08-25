import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { db } from '../config/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import ChiChiReaction from './ChiChiReaction';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const ChiChiReactionManager = ({ roomId, currentUserId }) => {
  const [reactions, setReactions] = useState([]);
  const activeReactions = useRef({});
  
  useEffect(() => {
    if (!roomId) return;
    
    const q = query(
      collection(db, 'reactions'),
      where('roomId', '==', roomId),
      where('isChiChi', '==', true)
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const reaction = {
            id: change.doc.id,
            ...change.doc.data(),
          };
          
          // Only show reactions not from the current user
          if (reaction.userId === currentUserId) return;
          
          // Skip if we've already shown this reaction
          if (activeReactions.current[reaction.id]) return;
          
          // Add to active reactions
          activeReactions.current[reaction.id] = true;
          
          // Add to state with random position
          setReactions(prev => [
            ...prev,
            {
              ...reaction,
              position: {
                left: 50 + Math.random() * (SCREEN_WIDTH - 150),
                top: 100 + Math.random() * 200,
              },
            },
          ]);
          
          // Auto-remove after animation completes
          setTimeout(() => {
            setReactions(prev => prev.filter(r => r.id !== reaction.id));
            delete activeReactions.current[reaction.id];
          }, 3000);
        }
      });
    });
    
    return () => unsubscribe();
  }, [roomId, currentUserId]);
  
  const handleReactionComplete = (id) => {
    setReactions(prev => prev.filter(r => r.id !== id));
  };
  
  return (
    <View style={styles.container} pointerEvents="none">
      {reactions.map((reaction) => (
        <ChiChiReaction
          key={reaction.id}
          reaction={reaction.emoji}
          style={reaction.position}
          onComplete={() => handleReactionComplete(reaction.id)}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    pointerEvents: 'none',
  },
});

export default ChiChiReactionManager;

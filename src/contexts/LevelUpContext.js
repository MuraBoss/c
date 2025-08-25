import React, { createContext, useState, useContext, useCallback } from 'react';
import { View } from 'react-native';
import LevelUpNotification from '../components/LevelUpNotification';

const LevelUpContext = createContext();

export const LevelUpProvider = ({ children }) => {
  const [currentNotification, setCurrentNotification] = useState(null);
  const [queue, setQueue] = useState([]);
  const [isShowing, setIsShowing] = useState(false);

  const showLevelUp = useCallback((level) => {
    const newNotification = { level, id: Date.now() };
    
    if (isShowing) {
      // If already showing, add to queue
      setQueue(prev => [...prev, newNotification]);
    } else {
      // Show immediately if nothing is showing
      setCurrentNotification(newNotification);
      setIsShowing(true);
    }
  }, [isShowing]);

  const handleNotificationClose = useCallback(() => {
    if (queue.length > 0) {
      // Show next notification in queue
      const [nextNotification, ...remainingQueue] = queue;
      setCurrentNotification(nextNotification);
      setQueue(remainingQueue);
    } else {
      // No more notifications to show
      setIsShowing(false);
      setCurrentNotification(null);
    }
  }, [queue]);

  return (
    <LevelUpContext.Provider value={{ showLevelUp }}>
      {children}
      {currentNotification && (
        <LevelUpNotification
          level={currentNotification.level}
          visible={isShowing}
          onClose={handleNotificationClose}
        />
      )}
    </LevelUpContext.Provider>
  );
};

export const useLevelUp = () => {
  const context = useContext(LevelUpContext);
  if (!context) {
    throw new Error('useLevelUp must be used within a LevelUpProvider');
  }
  return context;
};

export default LevelUpContext;

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Dimensions, TouchableWithoutFeedback } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import PropTypes from 'prop-types';

export const XP_ACTION_ICONS = {
  chat_message: '💬',
  send_gift: '🎁',
  receive_gift: '🎁',
  stream_participation: '🎥',
  mini_game: '🎮',
  daily_login: '🔥',
  achievement: '🏆',
  referral: '👥',
  default: '✨',
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const XPGainNotification = ({ 
  amount, 
  type = 'default', 
  position = 'bottom', // 'top' or 'bottom'
  onComplete,
  autoDismiss = true,
  showXpBar = true,
  style 
}) => {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [currentXp, setCurrentXp] = useState(0);
  const [targetXp, setTargetXp] = useState(0);
  const [level, setLevel] = useState(1);
  
  const animation = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const xpCounter = useRef(0);
  
  // XP requirements per level (example: 100 * level^1.5)
  const getXpForNextLevel = (lvl) => Math.floor(100 * Math.pow(lvl, 1.5));
  
  useEffect(() => {
    // Set initial values
    const currentLevelXp = getXpForNextLevel(level);
    setCurrentXp(0);
    setTargetXp(amount);
    
    // Animate in
    Animated.spring(animation, {
      toValue: 1,
      friction: 7,
      tension: 40,
      useNativeDriver: true,
    }).start();
    
    // Animate XP counter
    if (amount > 0) {
      // Haptic feedback for XP gain
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      // Animate progress bar
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 1500,
        easing: Easing.out(Easing.exp),
        useNativeDriver: false,
      }).start();
      
      // Auto-dismiss after animation
      if (autoDismiss) {
        const timer = setTimeout(() => {
          handleDismiss();
        }, 3000);
        
        return () => clearTimeout(timer);
      }
    }
  }, []);
  
  const handleDismiss = () => {
    Animated.timing(animation, {
      toValue: 0,
      duration: 300,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(() => {
      setVisible(false);
      if (onComplete) onComplete();
    });
  };
  
  // Interpolations
  const translateY = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [position === 'bottom' ? 20 : -20, 0],
  });

  const opacity = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const scale = animation.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.8, 1.1, 1],
  });
  
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });
  
  const xpCounterValue = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, amount],
  });

  if (!visible) return null;
  
  return (
    <TouchableWithoutFeedback onPress={handleDismiss}>
      <Animated.View 
        style={[
          styles.container,
          position === 'top' ? styles.topContainer : styles.bottomContainer,
          {
            opacity,
            transform: [{ translateY }, { scale }],
          },
          style,
        ]}
      >
        <LinearGradient
          colors={['rgba(40, 40, 60, 0.95)', 'rgba(30, 30, 50, 0.95)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.gradient}
        >
          <View style={styles.content}>
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>{XP_ACTION_ICONS[type] || XP_ACTION_ICONS.default}</Text>
            </View>
            
            <View style={styles.textContainer}>
              <View style={styles.xpRow}>
                <Text style={styles.xpText}>
                  <Animated.Text>
                    {xpCounterValue.interpolate({
                      inputRange: [0, amount],
                      outputRange: ['+0', `+${amount}`],
                    })}
                  </Animated.Text>
                  <Text style={styles.xpLabel}> XP</Text>
                </Text>
                <Text style={styles.actionText} numberOfLines={1}>
                  {type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                </Text>
              </View>
              
              {showXpBar && (
                <View style={styles.progressBarContainer}>
                  <Animated.View 
                    style={[
                      styles.progressBar,
                      { width: progressWidth }
                    ]} 
                  />
                </View>
              )}
            </View>
            
            <View style={styles.closeButton}>
              <Text style={styles.closeIcon}>✕</Text>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    zIndex: 1000,
  },
  topContainer: {
    top: 50,
  },
  bottomContainer: {
    bottom: 30,
  },
  gradient: {
    padding: 1,
    borderRadius: 14,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(30, 30, 50, 0.95)', // Fallback color
  },
  iconContainer: {
    marginRight: 12,
    backgroundColor: 'rgba(108, 92, 231, 0.2)',
    borderRadius: 12,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(108, 92, 231, 0.4)',
  },
  icon: {
    fontSize: 20,
  },
  textContainer: {
    flex: 1,
  },
  xpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  xpText: {
    color: '#fff',
    fontFamily: 'Inter-Bold',
    fontSize: 16,
    marginRight: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  xpLabel: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
  },
  actionText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 6,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#6C5CE7',
    borderRadius: 2,
  },
  closeButton: {
    padding: 4,
    marginLeft: 8,
    borderRadius: 12,
  },
  closeIcon: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 16,
    lineHeight: 16,
    width: 20,
    height: 20,
    textAlign: 'center',
    textAlignVertical: 'center',
  },
});

XPGainNotification.propTypes = {
  amount: PropTypes.number.isRequired,
  type: PropTypes.oneOf([
    'chat_message',
    'send_gift',
    'receive_gift',
    'stream_participation',
    'mini_game',
    'daily_login',
    'achievement',
    'referral',
    'default'
  ]),
  position: PropTypes.oneOf(['top', 'bottom']),
  onComplete: PropTypes.func,
  autoDismiss: PropTypes.bool,
  showXpBar: PropTypes.bool,
  style: PropTypes.object,
};

XPGainNotification.defaultProps = {
  type: 'default',
  position: 'bottom',
  autoDismiss: true,
  showXpBar: true,
};

export default React.memo(XPGainNotification);

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

// Gift Animation Components as specified in global prompts
export const GiftAnimations = {
  // 1. Sweetie Pop - 1 Gem Drop
  SweetiePopAnimation: ({ onComplete }) => {
    const [fadeAnim] = useState(new Animated.Value(0));
    const [scaleAnim] = useState(new Animated.Value(0));
    const [translateY] = useState(new Animated.Value(height));

    useEffect(() => {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: height * 0.4,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ]).start(() => onComplete && onComplete());
    }, []);

    return (
      <Animated.View style={[
        styles.animationContainer,
        {
          opacity: fadeAnim,
          transform: [
            { scale: scaleAnim },
            { translateY: translateY }
          ]
        }
      ]}>
        <Text style={styles.giftEmoji}>🍬</Text>
        <Text style={styles.giftText}>Sweetie Pop!</Text>
      </Animated.View>
    );
  },

  // 2. Flower Burst - 5 Gem Drops
  FlowerBurstAnimation: ({ onComplete }) => {
    const [animations] = useState(
      Array.from({ length: 8 }, () => ({
        opacity: new Animated.Value(0),
        scale: new Animated.Value(0),
        translateX: new Animated.Value(0),
        translateY: new Animated.Value(0),
        rotate: new Animated.Value(0),
      }))
    );

    useEffect(() => {
      const animateFlowers = animations.map((anim, index) => {
        const angle = (index * 45) * Math.PI / 180;
        const distance = 150;
        
        return Animated.sequence([
          Animated.parallel([
            Animated.timing(anim.opacity, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.spring(anim.scale, {
              toValue: 1,
              tension: 100,
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(anim.translateX, {
              toValue: Math.cos(angle) * distance,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(anim.translateY, {
              toValue: Math.sin(angle) * distance,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(anim.rotate, {
              toValue: 360,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(anim.opacity, {
              toValue: 0,
              duration: 800,
              useNativeDriver: true,
            }),
          ]),
        ]);
      });

      Animated.parallel(animateFlowers).start(() => onComplete && onComplete());
    }, []);

    return (
      <View style={styles.centerContainer}>
        {animations.map((anim, index) => (
          <Animated.View
            key={index}
            style={[
              styles.petalContainer,
              {
                opacity: anim.opacity,
                transform: [
                  { scale: anim.scale },
                  { translateX: anim.translateX },
                  { translateY: anim.translateY },
                  { rotate: anim.rotate.interpolate({
                    inputRange: [0, 360],
                    outputRange: ['0deg', '360deg']
                  }) }
                ]
              }
            ]}
          >
            <Text style={styles.petalEmoji}>🌸</Text>
          </Animated.View>
        ))}
        <Text style={styles.centerGiftText}>Flower Burst!</Text>
      </View>
    );
  },

  // 3. Mini Dragon - 40 Gem Drops
  MiniDragonAnimation: ({ onComplete }) => {
    const [dragonAnim] = useState({
      translateX: new Animated.Value(-100),
      translateY: new Animated.Value(0),
      opacity: new Animated.Value(0),
      scale: new Animated.Value(0.5),
    });
    const [sparkAnim] = useState(new Animated.Value(0));

    useEffect(() => {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(dragonAnim.opacity, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.spring(dragonAnim.scale, {
            toValue: 1,
            tension: 80,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(dragonAnim.translateX, {
            toValue: width + 100,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(dragonAnim.translateY, {
            toValue: -50,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.loop(
            Animated.timing(sparkAnim, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }),
            { iterations: 10 }
          ),
        ]),
      ]).start(() => onComplete && onComplete());
    }, []);

    return (
      <Animated.View style={[
        styles.dragonContainer,
        {
          opacity: dragonAnim.opacity,
          transform: [
            { translateX: dragonAnim.translateX },
            { translateY: dragonAnim.translateY },
            { scale: dragonAnim.scale }
          ]
        }
      ]}>
        <Text style={styles.dragonEmoji}>🐉</Text>
        <Animated.View style={[
          styles.sparkContainer,
          { opacity: sparkAnim }
        ]}>
          <Text style={styles.sparkEmoji}>✨🔥✨</Text>
        </Animated.View>
      </Animated.View>
    );
  },

  // 4. Boba Love - 10 Gem Drops
  BobaLoveAnimation: ({ onComplete }) => {
    const [bobaAnim] = useState({
      scale: new Animated.Value(0),
      opacity: new Animated.Value(0),
      translateY: new Animated.Value(100),
    });
    const [heartsAnim] = useState(
      Array.from({ length: 5 }, () => ({
        opacity: new Animated.Value(0),
        translateY: new Animated.Value(0),
        scale: new Animated.Value(0),
      }))
    );

    useEffect(() => {
      Animated.sequence([
        Animated.parallel([
          Animated.spring(bobaAnim.scale, {
            toValue: 1.2,
            tension: 100,
            useNativeDriver: true,
          }),
          Animated.timing(bobaAnim.opacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(bobaAnim.translateY, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          ...heartsAnim.map((heart, index) => 
            Animated.sequence([
              Animated.delay(index * 200),
              Animated.parallel([
                Animated.timing(heart.opacity, {
                  toValue: 1,
                  duration: 300,
                  useNativeDriver: true,
                }),
                Animated.spring(heart.scale, {
                  toValue: 1,
                  tension: 100,
                  useNativeDriver: true,
                }),
                Animated.timing(heart.translateY, {
                  toValue: -150,
                  duration: 1500,
                  useNativeDriver: true,
                }),
              ]),
              Animated.timing(heart.opacity, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
              }),
            ])
          ),
          Animated.timing(bobaAnim.opacity, {
            toValue: 0,
            duration: 1000,
            delay: 1000,
            useNativeDriver: true,
          }),
        ]),
      ]).start(() => onComplete && onComplete());
    }, []);

    return (
      <View style={styles.centerContainer}>
        <Animated.View style={[
          styles.bobaContainer,
          {
            opacity: bobaAnim.opacity,
            transform: [
              { scale: bobaAnim.scale },
              { translateY: bobaAnim.translateY }
            ]
          }
        ]}>
          <Text style={styles.bobaEmoji}>🧋</Text>
        </Animated.View>
        {heartsAnim.map((heart, index) => (
          <Animated.View
            key={index}
            style={[
              styles.heartContainer,
              {
                opacity: heart.opacity,
                transform: [
                  { scale: heart.scale },
                  { translateY: heart.translateY },
                  { translateX: (index - 2) * 30 }
                ]
              }
            ]}
          >
            <Text style={styles.heartEmoji}>💕</Text>
          </Animated.View>
        ))}
      </View>
    );
  },

  // 5. Chi-Paw Hug - 15 Gem Drops
  ChiPawHugAnimation: ({ onComplete }) => {
    const [pawAnim] = useState({
      translateX: new Animated.Value(-width),
      scale: new Animated.Value(0.5),
      opacity: new Animated.Value(0),
    });
    const [pawPrintsAnim] = useState(
      Array.from({ length: 4 }, () => ({
        opacity: new Animated.Value(0),
        scale: new Animated.Value(0),
      }))
    );

    useEffect(() => {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(pawAnim.opacity, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.spring(pawAnim.scale, {
            toValue: 1,
            tension: 80,
            useNativeDriver: true,
          }),
          Animated.timing(pawAnim.translateX, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          ...pawPrintsAnim.map((print, index) => 
            Animated.sequence([
              Animated.delay(index * 150),
              Animated.parallel([
                Animated.timing(print.opacity, {
                  toValue: 0.8,
                  duration: 400,
                  useNativeDriver: true,
                }),
                Animated.spring(print.scale, {
                  toValue: 1,
                  tension: 100,
                  useNativeDriver: true,
                }),
              ]),
              Animated.timing(print.opacity, {
                toValue: 0,
                duration: 1000,
                useNativeDriver: true,
              }),
            ])
          ),
          Animated.timing(pawAnim.translateX, {
            toValue: width,
            duration: 1000,
            delay: 1000,
            useNativeDriver: true,
          }),
        ]),
      ]).start(() => onComplete && onComplete());
    }, []);

    return (
      <View style={styles.fullScreenContainer}>
        <Animated.View style={[
          styles.pawContainer,
          {
            opacity: pawAnim.opacity,
            transform: [
              { translateX: pawAnim.translateX },
              { scale: pawAnim.scale }
            ]
          }
        ]}>
          <Text style={styles.pawEmoji}>🐾</Text>
        </Animated.View>
        {pawPrintsAnim.map((print, index) => (
          <Animated.View
            key={index}
            style={[
              styles.pawPrintContainer,
              {
                opacity: print.opacity,
                transform: [{ scale: print.scale }],
                left: 50 + (index * 80),
                top: height * 0.3 + (index % 2) * 50,
              }
            ]}
          >
            <Text style={styles.pawPrintEmoji}>🐾</Text>
          </Animated.View>
        ))}
      </View>
    );
  },
};

const styles = StyleSheet.create({
  animationContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    left: width * 0.5 - 50,
    width: 100,
    height: 100,
    zIndex: 1000,
  },
  centerContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    left: width * 0.5 - 75,
    top: height * 0.4,
    width: 150,
    height: 150,
    zIndex: 1000,
  },
  fullScreenContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  giftEmoji: {
    fontSize: 48,
    textAlign: 'center',
  },
  giftText: {
    color: '#DA1F62',
    fontFamily: 'Inter-Bold',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 8,
    textShadowColor: 'rgba(218, 31, 98, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  centerGiftText: {
    position: 'absolute',
    color: '#4ECDC4',
    fontFamily: 'Inter-Bold',
    fontSize: 18,
    textAlign: 'center',
    top: 80,
    textShadowColor: 'rgba(76, 205, 196, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  petalContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  petalEmoji: {
    fontSize: 24,
  },
  dragonContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    top: height * 0.4,
    left: 0,
  },
  dragonEmoji: {
    fontSize: 60,
  },
  sparkContainer: {
    position: 'absolute',
    top: -10,
    right: -20,
  },
  sparkEmoji: {
    fontSize: 20,
  },
  bobaContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bobaEmoji: {
    fontSize: 80,
  },
  heartContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartEmoji: {
    fontSize: 24,
  },
  pawContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    top: height * 0.4,
    left: 0,
  },
  pawEmoji: {
    fontSize: 100,
  },
  pawPrintContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pawPrintEmoji: {
    fontSize: 30,
    color: '#DA1F62',
  },
});

export default GiftAnimations;

import React from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

class ChiChiReaction extends React.Component {
  state = {
    animation: new Animated.Value(0),
    position: new Animated.Value(0),
    opacity: new Animated.Value(0),
  };

  componentDidMount() {
    this.startAnimation();
  }

  startAnimation = () => {
    const { animation, position, opacity } = this.state;
    
    // Reset values
    animation.setValue(0);
    position.setValue(0);
    opacity.setValue(0);

    // Create animation sequence
    Animated.sequence([
      // Fade in
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      // Bounce
      Animated.sequence([
        Animated.spring(animation, {
          toValue: 1,
          friction: 4,
          tension: 50,
          useNativeDriver: true,
        }),
        Animated.spring(animation, {
          toValue: 0,
          friction: 4,
          tension: 50,
          useNativeDriver: true,
        }),
      ]),
      // Float up and fade out
      Animated.parallel([
        Animated.timing(position, {
          toValue: -50,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      if (this.props.onComplete) {
        this.props.onComplete();
      }
    });
  };

  render() {
    const { reaction, style } = this.props;
    const { animation, position, opacity } = this.state;

    const scale = animation.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [0.8, 1.2, 1],
    });

    const translateY = position.interpolate({
      inputRange: [-50, 0],
      outputRange: [-50, 0],
    });

    return (
      <Animated.View
        style={[
          styles.container,
          style,
          {
            opacity,
            transform: [
              { scale },
              { translateY },
            ],
          },
        ]}
      >
        <View style={styles.bubble}>
          <Text style={styles.reaction}>{reaction}</Text>
        </View>
      </Animated.View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 1000,
  },
  bubble: {
    backgroundColor: 'rgba(110, 69, 226, 0.9)',
    borderRadius: 20,
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  reaction: {
    fontSize: 20,
    lineHeight: 24,
  },
});

export default ChiChiReaction;

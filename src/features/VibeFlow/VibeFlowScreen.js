import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import VibeFlowEditor from './components/VibeFlowEditor';

const VibeFlowScreen = ({ route }) => {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <VibeFlowEditor route={route} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
});

export default VibeFlowScreen;

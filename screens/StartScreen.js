import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useAudioPlayer } from 'expo-audio';

export default function StartScreen({ onStart }) {
  const startPlayer = useAudioPlayer(require('../assets/sounds/start.wav'));

  function handleStart() {
    try {
      startPlayer.seekTo(0);
      startPlayer.play();
    } catch (error) {
      console.log('Start sound failed:', error);
    }

    setTimeout(() => {
      onStart();
    }, 600);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.titleSection}>
          <Text style={styles.titleMain}>TAP OR</Text>
          <Text style={styles.titleAccent}>TRAP!</Text>
          <Text style={styles.tagline}>One tap. One chance.</Text>
        </View>

        <View style={styles.middleSection}>
          <View style={styles.emojiRow}>
            <Text style={styles.emoji}>🏀</Text>
            <Text style={styles.emojiVs}>VS</Text>
            <Text style={styles.emoji}>💣</Text>
          </View>

          <View style={styles.instrCard}>
            <View style={styles.instrRow}>
              <Text style={styles.instrIcon}>🏀</Text>
              <Text style={styles.instrText}>
                <Text style={styles.green}>Tap the ball</Text>
                {'  →  +1 point'}
              </Text>
            </View>

            <View style={styles.instrDivider} />

            <View style={styles.instrRow}>
              <Text style={styles.instrIcon}>💣</Text>
              <Text style={styles.instrText}>
                <Text style={styles.green}>Ignore the bomb</Text>
                {'  →  stay alive'}
              </Text>
            </View>

            <View style={styles.instrDivider} />

            <View style={styles.instrRow}>
              <Text style={styles.instrIcon}>🏀</Text>
              <Text style={styles.instrText}>
                <Text style={styles.red}>Ignore the ball</Text>
                {'  →  GAME OVER'}
              </Text>
            </View>

            <View style={styles.instrDivider} />

            <View style={styles.instrRow}>
              <Text style={styles.instrIcon}>💥</Text>
              <Text style={styles.instrText}>
                <Text style={styles.red}>Tap a bomb</Text>
                {'  →  GAME OVER'}
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.startBtn} onPress={handleStart} activeOpacity={0.8}>
          <Text style={styles.startBtnText}>▶  START GAME</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0b1a35',
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleSection: {
    alignItems: 'center',
    marginTop: 20,
  },
  titleMain: {
    fontFamily: 'System',
    fontSize: 40,
    fontWeight: '900',
    color: '#f4f9ff',
    letterSpacing: 2,
  },
  titleAccent: {
    fontSize: 52,
    fontWeight: '900',
    color: '#00d9e8',
    letterSpacing: 3,
    lineHeight: 58,
    textShadowColor: 'rgba(0,217,232,0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  tagline: {
    fontSize: 13,
    color: 'rgba(244,249,255,0.45)',
    letterSpacing: 2,
    marginTop: 6,
    textTransform: 'uppercase',
  },
  middleSection: {
    width: '100%',
    alignItems: 'center',
    gap: 18,
  },
  emojiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  emoji: {
    fontSize: 52,
  },
  emojiVs: {
    fontSize: 16,
    fontWeight: '800',
    color: 'rgba(244,249,255,0.35)',
    letterSpacing: 3,
  },
  instrCard: {
    width: '100%',
    backgroundColor: 'rgba(0,217,232,0.05)',
    borderWidth: 1.5,
    borderColor: 'rgba(0,217,232,0.18)',
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  instrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  instrIcon: {
    fontSize: 22,
    width: 30,
    textAlign: 'center',
  },
  instrText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#f4f9ff',
    flex: 1,
  },
  instrDivider: {
    height: 1,
    backgroundColor: 'rgba(0,217,232,0.12)',
  },
  green: { color: '#4dff91' },
  red: { color: '#ff3a5c' },
  startBtn: {
    width: '100%',
    backgroundColor: '#00d9e8',
    paddingVertical: 18,
    borderRadius: 18,
    alignItems: 'center',
    shadowColor: '#00d9e8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 8,
    marginBottom: 10,
  },
  startBtnText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#06141f',
    letterSpacing: 2,
  },
});
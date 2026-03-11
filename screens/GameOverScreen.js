import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';

export default function GameOverScreen({ score, highScore, reason, onPlayAgain, onHome }) {
  const isNewRecord = score > 0 && score >= highScore;

  const failIcon = reason === 'miss' ? '🏀' : '💣';
  const failMessage =
    reason === 'miss'
      ? 'Too slow! You missed the ball.'
      : 'Boom! You tapped the bomb.';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={onHome} activeOpacity={0.7}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.centerContent}>
          <Text style={styles.overLabel}>ROUND ENDED</Text>
          <Text style={styles.overTitle}>GAME</Text>
          <Text style={styles.overTitle}>OVER</Text>
          <Text style={styles.bombDecor}>{failIcon}</Text>
          <Text style={styles.bombCaption}>{failMessage}</Text>

          <View style={styles.cardsContainer}>
            <View style={[styles.card, styles.cardScore]}>
              <Text style={styles.cardLabel}>YOUR SCORE</Text>
              <Text style={styles.cardValue}>{String(score).padStart(3, '0')}</Text>
            </View>

            <View style={[styles.card, styles.cardBest]}>
              <View>
                <Text style={styles.cardLabel}>HIGH SCORE</Text>
                <Text style={[styles.cardValue, styles.cardValueBest]}>
                  {String(highScore).padStart(3, '0')}
                </Text>
              </View>

              {isNewRecord && (
                <View style={styles.recordBadge}>
                  <Text style={styles.recordText}>★ NEW BEST!</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.playAgainBtn}
          onPress={onPlayAgain}
          activeOpacity={0.8}
        >
          <Text style={styles.playAgainText}>↺  PLAY AGAIN</Text>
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
    paddingTop: 16,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(0,217,232,0.07)',
    borderWidth: 1.5,
    borderColor: 'rgba(0,217,232,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 18,
    color: '#00d9e8',
    fontWeight: '700',
  },

  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 3,
    color: '#ff3a5c',
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  overTitle: {
    fontSize: 42,
    fontWeight: '900',
    color: '#f4f9ff',
    letterSpacing: 2,
    lineHeight: 48,
    marginBottom: 10,
  },
  bombDecor: {
    fontSize: 60,
    marginVertical: 4,
  },
  bombCaption: {
    fontSize: 14,
    fontWeight: '700',
    color: 'rgba(244,249,255,0.4)',
    letterSpacing: 0.5,
    marginTop: 6,
    marginBottom: 18,
  },

  cardsContainer: {
    width: '100%',
    marginTop: 8,
  },
  card: {
    width: '100%',
    paddingHorizontal: 22,
    paddingVertical: 16,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardScore: {
    backgroundColor: 'rgba(255,58,92,0.07)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,58,92,0.22)',
    marginBottom: 12,
  },
  cardBest: {
    backgroundColor: 'rgba(0,217,232,0.05)',
    borderWidth: 1.5,
    borderColor: 'rgba(0,217,232,0.18)',
  },
  cardLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    color: 'rgba(244,249,255,0.4)',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 36,
    fontWeight: '900',
    color: '#f4f9ff',
    letterSpacing: 1,
    lineHeight: 40,
  },
  cardValueBest: {
    color: '#00d9e8',
  },
  recordBadge: {
    backgroundColor: 'rgba(255,209,102,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,209,102,0.3)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  recordText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#ffd166',
    letterSpacing: 1,
  },

  playAgainBtn: {
    width: '100%',
    backgroundColor: '#ff3a5c',
    paddingVertical: 18,
    borderRadius: 18,
    alignItems: 'center',
  },
  playAgainText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#f4f9ff',
    letterSpacing: 2,
  },
});
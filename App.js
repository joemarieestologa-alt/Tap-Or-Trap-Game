import React, { useState, useEffect, useRef } from 'react';
import { Animated, Easing, Image, View, Text, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAudioPlayer } from 'expo-audio';
import StartScreen from './screens/StartScreen';
import GameScreen from './screens/GameScreen';
import GameOverScreen from './screens/GameOverScreen';

const HIGH_SCORE_KEY = 'one_button_game_high_score';

export default function App() {
  const [screen, setScreen] = useState('splash');
  const [finalScore, setFinalScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOverReason, setGameOverReason] = useState('bomb');

  const fadeAnim         = useRef(new Animated.Value(1)).current;
  const splashIconOpacity = useRef(new Animated.Value(0)).current;
  const splashIconScale   = useRef(new Animated.Value(0.6)).current;
  const isTransitioningRef = useRef(false);

  // ── Background music ─────────────────────────────────────
  const bgMusic      = useAudioPlayer(require('./assets/sounds/background.mp3'));
  const musicFadeRef = useRef(null); // holds the fade interval id

  function fadeMusicTo(targetVolume, durationMs, onDone) {
    if (musicFadeRef.current) {
      clearInterval(musicFadeRef.current);
      musicFadeRef.current = null;
    }

    const steps    = 30;
    const interval = Math.max(16, Math.floor(durationMs / steps));
    let   step     = 0;

    // Clamp starting volume to valid range
    let startVol;
    try { startVol = bgMusic.volume ?? 1.0; } catch { startVol = 1.0; }
    startVol = Math.min(1, Math.max(0, startVol));

    const delta = (targetVolume - startVol) / steps;

    musicFadeRef.current = setInterval(() => {
      step++;
      const newVol = Math.min(1, Math.max(0, startVol + delta * step));
      try { bgMusic.volume = newVol; } catch { /* ignore */ }

      if (step >= steps) {
        clearInterval(musicFadeRef.current);
        musicFadeRef.current = null;
        if (onDone) onDone();
      }
    }, interval);
  }

  // ─────────────────────────────────────────────────────────

  useEffect(() => {
    loadHighScore();

    // Splash icon animates in, then music starts and screen transitions
    Animated.parallel([
      Animated.timing(splashIconOpacity, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(splashIconScale, {
        toValue: 1,
        friction: 5,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setTimeout(() => {
        // Start background music looping at full volume
        try {
          bgMusic.loop   = true;
          bgMusic.volume = 1.0;
          bgMusic.play();
        } catch (e) {
          console.log('BG music start failed:', e);
        }
        changeScreenSmoothly('start');
      }, 850);
    });

    return () => {
      if (musicFadeRef.current) clearInterval(musicFadeRef.current);
    };
  }, []);

  async function loadHighScore() {
    try {
      const saved = await AsyncStorage.getItem(HIGH_SCORE_KEY);
      if (saved !== null) setHighScore(Number(saved));
    } catch (e) {
      console.log('Failed to load high score:', e);
    }
  }

  async function saveHighScore(value) {
    try {
      await AsyncStorage.setItem(HIGH_SCORE_KEY, String(value));
    } catch (e) {
      console.log('Failed to save high score:', e);
    }
  }

  function changeScreenSmoothly(nextScreen) {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;

    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 260,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      setScreen(nextScreen);
      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start(() => {
        isTransitioningRef.current = false;
      });
    });
  }

  function handleStartGame() {
    // Slightly duck volume while in-game
    fadeMusicTo(0.28, 700);
    changeScreenSmoothly('game');
  }

  async function handleGameOver(score, reason) {
    let newHigh = highScore;
    if (score > highScore) {
      newHigh = score;
      setHighScore(newHigh);
      await saveHighScore(newHigh);
    }
    setFinalScore(score);
    setGameOverReason(reason);

    // Fade music out over ~550 ms to coincide with screen transition
    fadeMusicTo(0, 550, () => {
      try { bgMusic.pause(); } catch { /* ignore */ }
    });

    changeScreenSmoothly('gameover');
  }

  function handlePlayAgain() {
    // Restart music quietly then fade up to ducked level
    try {
      bgMusic.seekTo(0);
      bgMusic.volume = 0;
      bgMusic.loop   = true;
      bgMusic.play();
    } catch (e) {
      console.log('BG music restart failed:', e);
    }
    fadeMusicTo(0.28, 600);
    changeScreenSmoothly('game');
  }

  function handleHome() {
    // Resume music and fade back to full volume
    try {
      bgMusic.seekTo(0);
      bgMusic.volume = 0;
      bgMusic.loop   = true;
      bgMusic.play();
    } catch (e) {
      console.log('BG music home restart failed:', e);
    }
    fadeMusicTo(1.0, 700);
    changeScreenSmoothly('start');
  }

  let content = null;

  if (screen === 'splash') {
    content = (
      <View style={splashStyles.container}>
        <Animated.View
          style={[
            splashStyles.iconWrap,
            {
              opacity:   splashIconOpacity,
              transform: [{ scale: splashIconScale }],
            },
          ]}
        >
          <Image
            source={require('./assets/icon.png')}
            style={splashStyles.icon}
          />
          <Text style={splashStyles.title}>TAP OR TRAP!</Text>
          <Text style={splashStyles.tagline}>ONE TAP. ONE CHANCE.</Text>
        </Animated.View>
      </View>
    );
  } else if (screen === 'start') {
    content = <StartScreen onStart={handleStartGame} />;
  } else if (screen === 'game') {
    content = <GameScreen onGameOver={handleGameOver} highScore={highScore} />;
  } else if (screen === 'gameover') {
    content = (
      <GameOverScreen
        score={finalScore}
        highScore={highScore}
        reason={gameOverReason}
        onPlayAgain={handlePlayAgain}
        onHome={handleHome}
      />
    );
  }

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
      {content}
    </Animated.View>
  );
}

const splashStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1a35',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    alignItems: 'center',
  },
  icon: {
    width: 130,
    height: 130,
    borderRadius: 30,
  },
  title: {
    color: '#00d9e8',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 4,
    marginTop: 20,
    textShadowColor: 'rgba(0,217,232,0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },
  tagline: {
    color: 'rgba(244,249,255,0.4)',
    fontSize: 11,
    letterSpacing: 3,
    marginTop: 8,
  },
});
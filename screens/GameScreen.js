import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Animated,
  Easing,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useAudioPlayer } from 'expo-audio';

// ── Ball images ───────────────────────────────────────────────
const BALL_IMAGES = {
  basketball: require('../assets/balls/basketball.png'),
  golf:       require('../assets/balls/golf_ball.png'),
  bowling:    require('../assets/balls/bowling_ball.png'),
  tennis:     require('../assets/balls/tennis_ball.png'),
  dodgeball:  require('../assets/balls/dodgeball.png'),
};

// ── Bomb images ───────────────────────────────────────────────
const BOMB_IMAGES = {
  bomb_orange: require('../assets/bombs/orange_bomb.png'),
  bomb_white:  require('../assets/bombs/white_bomb.png'),
  bomb_black:  require('../assets/bombs/black_bomb.png'),
  bomb_green:  require('../assets/bombs/green_bomb.png'),
  bomb_red:    require('../assets/bombs/red_bomb.png'),
};

// ── Ball + matching bomb ──────────────────────────────────────
const BALL_TYPES = [
  { id: 'basketball', matchedBomb: 'bomb_orange', shadowColor: '#C45200' },
  { id: 'golf',       matchedBomb: 'bomb_white',  shadowColor: '#999999' },
  { id: 'bowling',    matchedBomb: 'bomb_black',  shadowColor: '#000000' },
  { id: 'tennis',     matchedBomb: 'bomb_green',  shadowColor: '#88AA00' },
  { id: 'dodgeball',  matchedBomb: 'bomb_red',    shadowColor: '#8B0000' },
];

// ── Game constants ────────────────────────────────────────────
const BALL_ROUND_DURATION = 2200;
const BOMB_ROUND_DURATION = 1925;
const BUTTON_SIZE         = 84;
const FIELD_PADDING       = 20;

// ── Helpers ───────────────────────────────────────────────────
function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateObject() {
  const isBomb = Math.random() < 0.4;
  const ball   = randomFrom(BALL_TYPES);
  if (isBomb) {
    return { type: 'bomb', bombId: ball.matchedBomb, shadowColor: ball.shadowColor, id: `${Date.now()}-${Math.random()}` };
  }
  return { type: 'ball', ballId: ball.id, shadowColor: ball.shadowColor, id: `${Date.now()}-${Math.random()}` };
}

function generateObjectOfType(type) {
  const ball = randomFrom(BALL_TYPES);
  if (type === 'bomb') {
    return { type: 'bomb', bombId: ball.matchedBomb, shadowColor: ball.shadowColor, id: `${Date.now()}-${Math.random()}` };
  }
  return { type: 'ball', ballId: ball.id, shadowColor: ball.shadowColor, id: `${Date.now()}-${Math.random()}` };
}

function randomPosition(fieldW, fieldH) {
  const maxX = Math.max(0, fieldW - BUTTON_SIZE - FIELD_PADDING * 2);
  const maxY = Math.max(0, fieldH - BUTTON_SIZE - FIELD_PADDING * 2);
  return {
    x: FIELD_PADDING + Math.random() * maxX,
    y: FIELD_PADDING + Math.random() * maxY,
  };
}

function getTimerDuration(baseMs, score) {
  const factor = Math.max(0.50, 1 - score * 0.018);
  return Math.floor(baseMs * factor);
}

function getRandomSpawnDelay(score) {
  const speedFactor = Math.max(0.40, 1 - score * 0.015);
  const r = Math.random();
  if (r < 0.30) return Math.floor((50  + Math.random() * 150) * speedFactor);
  if (r < 0.65) return Math.floor((300 + Math.random() * 350) * speedFactor);
  return         Math.floor((650 + Math.random() * 400) * speedFactor);
}

// ── Component ────────────────────────────────────────────────
export default function GameScreen({ onGameOver, highScore }) {
  const [score,      setScore]      = useState(0);
  const [currentObj, setCurrentObj] = useState(null);
  const [position,   setPosition]   = useState({ x: 0, y: 0 });
  const [fieldSize,  setFieldSize]  = useState({ width: 0, height: 0 });
  const [fieldReady, setFieldReady] = useState(false);
  const [isFailing,  setIsFailing]  = useState(false);

  // ── Countdown state ───────────────────────────────────────
  const [countdown, setCountdown] = useState(null); // null | 3 | 2 | 1
  const countdownScaleAnim  = useRef(new Animated.Value(1)).current;
  const countdownOpacAnim   = useRef(new Animated.Value(1)).current;

  const timerAnim     = useRef(new Animated.Value(1)).current;
  const popAnim       = useRef(new Animated.Value(0.86)).current;
  const pulseAnim     = useRef(new Animated.Value(1)).current;
  const failFlashAnim = useRef(new Animated.Value(0)).current;

  const timeoutRef    = useRef(null);
  const scoreRef      = useRef(0);
  const roundIdRef    = useRef(0);
  const startedRef    = useRef(false);
  const fieldSizeRef  = useRef({ width: 0, height: 0 });
  const currentObjRef = useRef(null);
  const pulseLoopRef  = useRef(null);
  const spawnPlanRef  = useRef([]);
  const delayTimerRef = useRef(null);
  const isFailingRef  = useRef(false);

  const gameOverPlayer = useAudioPlayer(require('../assets/sounds/gameover.wav'));
  const ballTapPlayer  = useAudioPlayer(require('../assets/sounds/balltap.wav'));

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  const clearRoundTimer = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const stopAnimations = useCallback(() => {
    timerAnim.stopAnimation();
    popAnim.stopAnimation();
    pulseAnim.stopAnimation();
    if (pulseLoopRef.current) {
      pulseLoopRef.current.stop();
      pulseLoopRef.current = null;
    }
  }, [timerAnim, popAnim, pulseAnim]);

  const startButtonAnimations = useCallback(
    (objType) => {
      popAnim.setValue(0.86);
      pulseAnim.setValue(1);

      Animated.spring(popAnim, {
        toValue: 1,
        friction: 6,
        tension: 130,
        useNativeDriver: true,
      }).start();

      if (objType === 'bomb') {
        pulseLoopRef.current = Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, {
              toValue: 1.045,
              duration: 220,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(pulseAnim, {
              toValue: 1,
              duration: 220,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ])
        );
        pulseLoopRef.current.start();
      }
    },
    [popAnim, pulseAnim]
  );

  function consumeOrGeneratePlan(score) {
    if (spawnPlanRef.current.length > 0) {
      return spawnPlanRef.current.shift();
    }

    const speedFactor = Math.max(0.40, 1 - score * 0.015);
    const rand = Math.random();
    let plan = [];

    if (rand < 0.45) {
      plan = [{ delay: getRandomSpawnDelay(score), forceType: null }];
    } else if (rand < 0.80) {
      const streakLen = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < streakLen; i++) {
        plan.push({
          delay:     Math.floor((60 + Math.random() * 200) * speedFactor),
          forceType: 'ball',
        });
      }
      if (Math.random() < 0.50) {
        plan.push({
          delay:     Math.floor((40 + Math.random() * 100) * speedFactor),
          forceType: 'bomb',
        });
      }
    } else {
      plan = [{
        delay:     Math.floor((50 + Math.random() * 120) * speedFactor),
        forceType: 'bomb',
      }];
    }

    const first = plan[0];
    spawnPlanRef.current = plan.slice(1);
    return first;
  }

  const failSequence = useCallback(
    async (reason) => {
      if (isFailing) return;

      isFailingRef.current = true;
      setIsFailing(true);
      roundIdRef.current += 1;
      clearRoundTimer();
      stopAnimations();

      if (delayTimerRef.current) {
        clearTimeout(delayTimerRef.current);
        delayTimerRef.current = null;
      }
      spawnPlanRef.current = [];

      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } catch (e) {
        console.log('Haptics failed:', e);
      }

      try {
        gameOverPlayer.seekTo(0);
        gameOverPlayer.play();
      } catch (e) {
        console.log('Game over sound failed:', e);
      }

      failFlashAnim.setValue(0);

      Animated.sequence([
        Animated.timing(failFlashAnim, { toValue: 1,    duration: 120, useNativeDriver: true }),
        Animated.timing(failFlashAnim, { toValue: 0.35, duration: 120, useNativeDriver: true }),
        Animated.timing(failFlashAnim, { toValue: 0.8,  duration: 100, useNativeDriver: true }),
        Animated.timing(failFlashAnim, { toValue: 0,    duration: 180, useNativeDriver: true }),
      ]).start(() => {
        onGameOver(scoreRef.current, reason);
      });
    },
    [clearRoundTimer, stopAnimations, failFlashAnim, gameOverPlayer, isFailing, onGameOver]
  );

  const spawnObject = useCallback(
    (fw, fh, forceType = null) => {
      if (fw <= 0 || fh <= 0 || isFailing) return;

      roundIdRef.current += 1;
      const thisRoundId = roundIdRef.current;

      clearRoundTimer();
      stopAnimations();

      const obj      = forceType ? generateObjectOfType(forceType) : generateObject();
      const pos      = randomPosition(fw, fh);
      const duration = obj.type === 'bomb'
        ? getTimerDuration(BOMB_ROUND_DURATION, scoreRef.current)
        : getTimerDuration(BALL_ROUND_DURATION, scoreRef.current);

      currentObjRef.current = obj;
      setCurrentObj(obj);
      setPosition(pos);

      timerAnim.setValue(1);
      Animated.timing(timerAnim, {
        toValue: 0,
        duration,
        useNativeDriver: false,
      }).start();

      startButtonAnimations(obj.type);

      timeoutRef.current = setTimeout(() => {
        if (roundIdRef.current !== thisRoundId || isFailing) return;

        if (obj.type === 'ball') {
          failSequence('miss');
        } else {
          spawnPlanRef.current = [];
          const latestField = fieldSizeRef.current;
          spawnObject(latestField.width, latestField.height);
        }
      }, duration);
    },
    [clearRoundTimer, stopAnimations, timerAnim, startButtonAnimations, failSequence, isFailing]
  );

  // ── Countdown logic ───────────────────────────────────────
  const startCountdown = useCallback(
    (fw, fh) => {
      const steps = [3, 2, 1];
      let i = 0;

      function showNext() {
        if (isFailingRef.current) return;

        if (i >= steps.length) {
          setCountdown(null);
          spawnObject(fw, fh);
          return;
        }

        const num = steps[i];
        setCountdown(num);

        // Each number pops in with a spring scale, then fades slightly before next
        countdownScaleAnim.setValue(1.5);
        countdownOpacAnim.setValue(1);

        Animated.parallel([
          Animated.spring(countdownScaleAnim, {
            toValue: 1,
            friction: 5,
            tension: 120,
            useNativeDriver: true,
          }),
          Animated.timing(countdownOpacAnim, {
            toValue: 1,
            duration: 100,
            useNativeDriver: true,
          }),
        ]).start();

        i++;

        // Fade out just before switching to next number
        setTimeout(() => {
          Animated.timing(countdownOpacAnim, {
            toValue: 0.15,
            duration: 200,
            useNativeDriver: true,
          }).start(() => showNext());
        }, 580);
      }

      showNext();
    },
    [spawnObject, countdownScaleAnim, countdownOpacAnim]
  );
  // ─────────────────────────────────────────────────────────

  useEffect(() => {
    if (
      fieldReady &&
      fieldSize.width > 0 &&
      fieldSize.height > 0 &&
      !startedRef.current
    ) {
      startedRef.current = true;
      startCountdown(fieldSize.width, fieldSize.height);
    }

    return () => {
      clearRoundTimer();
      stopAnimations();
      if (delayTimerRef.current) {
        clearTimeout(delayTimerRef.current);
        delayTimerRef.current = null;
      }
    };
  }, [fieldReady, fieldSize, startCountdown, clearRoundTimer, stopAnimations]);

  function handleTap() {
    if (!currentObjRef.current || isFailing) return;

    roundIdRef.current += 1;
    clearRoundTimer();
    stopAnimations();

    if (currentObjRef.current.type === 'bomb') {
      failSequence('bomb');
      return;
    }

    try {
      ballTapPlayer.seekTo(0);
      ballTapPlayer.play();
    } catch (e) {
      console.log('Ball tap sound failed:', e);
    }

    const nextScore = scoreRef.current + 1;
    scoreRef.current = nextScore;
    setScore(nextScore);

    const { delay, forceType } = consumeOrGeneratePlan(nextScore);

    setCurrentObj(null);
    currentObjRef.current = null;

    const latestField = fieldSizeRef.current;

    if (delayTimerRef.current) clearTimeout(delayTimerRef.current);

    delayTimerRef.current = setTimeout(() => {
      delayTimerRef.current = null;
      if (!isFailingRef.current) {
        spawnObject(latestField.width, latestField.height, forceType);
      }
    }, delay);
  }

  function onFieldLayout(e) {
    const { width, height } = e.nativeEvent.layout;
    const nextSize = { width, height };
    fieldSizeRef.current = nextSize;
    setFieldSize(nextSize);
    if (!fieldReady) setFieldReady(true);
  }

  const timerWidth = timerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  function getImageSource(obj) {
    if (obj.type === 'ball') return BALL_IMAGES[obj.ballId];
    return BOMB_IMAGES[obj.bombId];
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        <View style={styles.hud}>
          <View>
            <Text style={styles.hudLabel}>SCORE</Text>
            <Text style={styles.hudValue}>{String(score).padStart(3, '0')}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.hudLabel}>BEST</Text>
            <Text style={[styles.hudValue, { color: '#00d9e8' }]}>
              {String(highScore).padStart(3, '0')}
            </Text>
          </View>
        </View>

        <View style={styles.timerTrack}>
          <Animated.View style={[styles.timerFill, { width: timerWidth }]} />
        </View>
        <Text style={styles.timerLabel}>TIME</Text>

        <View style={styles.field} onLayout={onFieldLayout}>
          <Text style={styles.fieldWatermark}>TAP ZONE</Text>

          {fieldReady && currentObj && !isFailing && (
            <Animated.View
              key={currentObj.id}
              style={[
                styles.objectWrap,
                {
                  left:      position.x,
                  top:       position.y,
                  transform: [{ scale: popAnim }, { scale: pulseAnim }],
                },
              ]}
            >
              <TouchableOpacity
                onPress={handleTap}
                activeOpacity={0.82}
                style={[
                  styles.objectBtn,
                  {
                    shadowColor: currentObj.shadowColor,
                    borderColor: 'rgba(255,255,255,0.95)',
                  },
                ]}
              >
                <View style={styles.buttonBase} />
                <View style={styles.buttonInnerRing} />
                <View style={styles.buttonGloss} />
                <Image
                  source={getImageSource(currentObj)}
                  style={styles.objectImage}
                  resizeMode="contain"
                  fadeDuration={0}
                />
              </TouchableOpacity>
            </Animated.View>
          )}

          {/* ── Countdown overlay ─────────────────────────── */}
          {countdown !== null && (
            <View style={styles.countdownOverlay} pointerEvents="none">
              <Text style={styles.countdownGetReady}>GET READY</Text>
              <Animated.Text
                style={[
                  styles.countdownNumber,
                  {
                    opacity:   countdownOpacAnim,
                    transform: [{ scale: countdownScaleAnim }],
                  },
                ]}
              >
                {countdown}
              </Animated.Text>
            </View>
          )}

          <Animated.View
            pointerEvents="none"
            style={[styles.failOverlay, { opacity: failFlashAnim }]}
          />
        </View>

      </View>
    </SafeAreaView>
  );
}

// ── Styles ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0b1a35',
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 20,
  },
  hud: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 4,
    marginBottom: 10,
  },
  hudLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    color: 'rgba(244,249,255,0.4)',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  hudValue: {
    fontSize: 34,
    fontWeight: '900',
    color: '#f4f9ff',
    letterSpacing: 1,
    lineHeight: 38,
  },
  timerTrack: {
    height: 6,
    backgroundColor: 'rgba(0,217,232,0.1)',
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0,217,232,0.15)',
    marginHorizontal: 2,
  },
  timerFill: {
    height: '100%',
    borderRadius: 6,
    backgroundColor: '#00d9e8',
  },
  timerLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2,
    color: 'rgba(0,217,232,0.35)',
    textAlign: 'center',
    textTransform: 'uppercase',
    marginTop: 4,
    marginBottom: 10,
  },
  field: {
    flex: 1,
    backgroundColor: '#0a1628',
    borderWidth: 2,
    borderColor: 'rgba(0,217,232,0.2)',
    borderRadius: 22,
    overflow: 'hidden',
  },
  fieldWatermark: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 4,
    color: 'rgba(0,217,232,0.12)',
    textTransform: 'uppercase',
  },
  objectWrap: {
    position: 'absolute',
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
  },
  objectBtn: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a2743',
    borderWidth: 3,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.55,
    shadowRadius: 9,
    elevation: 11,
    overflow: 'hidden',
  },
  buttonBase: {
    position: 'absolute',
    width: BUTTON_SIZE - 4,
    height: BUTTON_SIZE - 4,
    borderRadius: (BUTTON_SIZE - 4) / 2,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderBottomWidth: 6,
    borderBottomColor: 'rgba(0,0,0,0.18)',
  },
  buttonInnerRing: {
    position: 'absolute',
    width: BUTTON_SIZE - 14,
    height: BUTTON_SIZE - 14,
    borderRadius: (BUTTON_SIZE - 14) / 2,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  buttonGloss: {
    position: 'absolute',
    top: 8,
    width: BUTTON_SIZE * 0.58,
    height: BUTTON_SIZE * 0.22,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  objectImage: {
    width: BUTTON_SIZE - 12,
    height: BUTTON_SIZE - 12,
    borderRadius: (BUTTON_SIZE - 12) / 2,
  },
  failOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 40, 70, 0.45)',
  },

  // ── Countdown ─────────────────────────────────────────────
  countdownOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 22, 40, 0.72)',
  },
  countdownGetReady: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 4,
    color: 'rgba(0,217,232,0.6)',
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  countdownNumber: {
    fontSize: 110,
    fontWeight: '900',
    color: '#f4f9ff',
    lineHeight: 115,
    textShadowColor: 'rgba(0,217,232,0.45)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 24,
  },
});
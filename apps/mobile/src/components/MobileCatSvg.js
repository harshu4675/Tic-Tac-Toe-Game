import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Ellipse, Path, Circle, G } from 'react-native-svg';
import { CAT_EXPRESSIONS } from '@scrollblock/ui';

export function MobileCatSvg({
  expression = 'judging',
  movementEnabled = true,
  paceSpeedMs = 3600,
  size = 156,
  strokeColor = '#09090B',
  fillColor = '#FFFFFF',
  mutedColor = '#F4F4F5'
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const spec = CAT_EXPRESSIONS[expression] || CAT_EXPRESSIONS.judging;

  useEffect(() => {
    if (!movementEnabled) {
      translateX.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(translateX, {
          toValue: 36,
          duration: paceSpeedMs / 2,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(translateX, {
          toValue: -36,
          duration: paceSpeedMs / 2,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        })
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [movementEnabled, paceSpeedMs, translateX]);

  const pupilRadius = 6.2 * spec.pupilScale;

  return (
    <Animated.View style={{ alignItems: 'center', transform: [{ translateX }] }}>
      <View>
        <Svg width={size} height={size} viewBox="0 0 200 180">
          <Path
            d="M42 172 C46 142, 66 132, 100 132 C134 132, 154 142, 158 172"
            fill={mutedColor}
            stroke={strokeColor}
            strokeWidth="3"
          />
          <Path d="M94 138 L106 138 L103 166 L100 172 L97 166 Z" fill={strokeColor} />
          <G rotation={spec.earTilt} origin="56, 54">
            <Path d="M46 72 L38 22 L78 48 Z" fill={fillColor} stroke={strokeColor} strokeWidth="3.2" />
          </G>
          <G rotation={-spec.earTilt} origin="144, 54">
            <Path d="M154 72 L162 22 L122 48 Z" fill={fillColor} stroke={strokeColor} strokeWidth="3.2" />
          </G>
          <Ellipse cx="100" cy="88" rx="58" ry="50" fill={fillColor} stroke={strokeColor} strokeWidth="3.2" />
          <Path d="M92 43 V56 M100 41 V59 M108 43 V56" stroke={strokeColor} strokeWidth="2.4" strokeLinecap="round" />
          <Ellipse cx="75" cy="84" rx="15" ry="12" fill={fillColor} stroke={strokeColor} strokeWidth="2.6" />
          <Circle cx="75" cy="84" r={pupilRadius} fill={strokeColor} />
          <Ellipse cx="125" cy="84" rx="15" ry="12" fill={fillColor} stroke={strokeColor} strokeWidth="2.6" />
          <Circle cx="125" cy="84" r={pupilRadius} fill={strokeColor} />
          {spec.eyelidOffset > 0 && (
            <>
              <Path
                d={`M59 ${73 + spec.eyelidOffset * 0.6} L91 ${75 + spec.eyelidOffset}`}
                stroke={strokeColor}
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <Path
                d={`M141 ${73 + spec.eyelidOffset * 0.6} L109 ${75 + spec.eyelidOffset}`}
                stroke={strokeColor}
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </>
          )}
          <Path d="M94 98 H106 L100 105 Z" fill={strokeColor} />
          <Path d={spec.mouthPath} stroke={strokeColor} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <Path
            d="M52 96 L22 92 M52 103 L20 105 M148 96 L178 92 M148 103 L180 105"
            stroke="#52525B"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </Svg>
      </View>
    </Animated.View>
  );
}

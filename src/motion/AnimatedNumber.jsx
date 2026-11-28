import React from 'react';
import { Text } from 'react-native';
import { useGsapCountUp } from './useGsapTween';
import { TABULAR_NUMS } from '../theme/tokens';

export default function AnimatedNumber({
  value = 0,
  prefix = '',
  suffix = '',
  duration = 0.5,
  reduceMotion = false,
  style,
}) {
  const animatedInt = useGsapCountUp(value, { duration, reduceMotion });

  return (
    <Text style={[TABULAR_NUMS, style]}>
      {prefix}
      {animatedInt}
      {suffix}
    </Text>
  );
}

import React, { forwardRef } from 'react';
import { ScrollView } from 'react-native';

const SmoothScrollView = forwardRef(function SmoothScrollView(
  { reduceMotion: _reduceMotion, children, ...restProps },
  forwardedRef
) {
  return (
    <ScrollView ref={forwardedRef} {...restProps}>
      {children}
    </ScrollView>
  );
});

export default SmoothScrollView;

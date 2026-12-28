import React, { useEffect, useRef } from 'react';
import { Animated, Image, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandMark, C } from '../theme';
import { useStore } from '../store';
import { useScreen } from '../web';

export default function Welcome() {
  const { setWelcomed } = useStore();
  const { width, height } = useScreen();
  const insets = useSafeAreaInsets();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(a, { toValue: 1, duration: 900, useNativeDriver: true }).start();
  }, []);
  const h = height * 0.62;

  return (
    <View style={{ flex: 1, backgroundColor: C.canvas }}>
      <Animated.View style={{ position: 'absolute', top: 0, width, height: h, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [1.08, 1] }) }] }}>
        <Image source={require('../../assets/backdrop.jpg')} style={{ width, height: h }} resizeMode="cover" />
        <LinearGradient colors={['rgba(22,22,26,0)', 'rgba(22,22,26,0.3)', C.canvas]} locations={[0, 0.55, 1]} style={{ position: 'absolute', width, height: h }} />
      </Animated.View>
      <Animated.View
        style={{
          flex: 1,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 12,
          paddingHorizontal: 24,
          opacity: a,
          transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
        }}
      >
        <BrandMark />
        <View style={{ flex: 1 }} />
        <Text style={{ fontSize: 36, fontWeight: '700', color: C.text }}>Snap your plate.{'\n'}Know your calories.</Text>
        <Text style={{ fontSize: 17, color: C.secondary, marginTop: 12 }}>
          Take a photo, confirm the dish, and log it in seconds. Your meals are saved on this phone.
        </Text>
        <Pressable
          onPress={setWelcomed}
          style={({ pressed }) => ({ marginTop: 32, height: 56, borderRadius: 28, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.97 : 1 }] })}
        >
          <Text style={{ fontSize: 19, fontWeight: '600', color: '#000' }}>Get started</Text>
        </Pressable>
        <Text style={{ fontSize: 13, color: C.secondary, textAlign: 'center', marginTop: 18 }}>
          Calorie numbers are estimates for standard servings, not medical advice.
        </Text>
      </Animated.View>
    </View>
  );
}

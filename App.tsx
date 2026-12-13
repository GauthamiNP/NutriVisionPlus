import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandMark, C, ViewfinderIcon } from './src/theme';
import { StoreProvider, useStore } from './src/store';
import Welcome from './src/screens/Welcome';
import Onboarding from './src/screens/Onboarding';
import Today from './src/screens/Today';
import History from './src/screens/History';
import Profile from './src/screens/Profile';
import Scan from './src/screens/Scan';

type Tab = 'today' | 'history' | 'profile';

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Gate />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

/** Splash → welcome → onboarding (no profile yet) → tabs. */
function Gate() {
  const s = useStore();
  if (!s.loaded)
    return (
      <View style={{ flex: 1, backgroundColor: C.canvas, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
        <BrandMark />
        <ActivityIndicator color={C.accent} />
      </View>
    );
  if (!s.welcomed && !s.profile) return <Welcome />;
  if (!s.profile) return <Onboarding />;
  return <Main />;
}

function Main() {
  const [tab, setTab] = useState<Tab>('today');
  const [scan, setScan] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: C.canvas }}>
      {tab === 'today' && <Today onScan={() => setScan(true)} />}
      {tab === 'history' && <History />}
      {tab === 'profile' && <Profile />}
      <TabBar tab={tab} onTab={setTab} onScan={() => setScan(true)} />
      <Scan visible={scan} onClose={() => setScan(false)} />
    </View>
  );
}

function TabBar({ tab, onTab, onScan }: { tab: Tab; onTab: (t: Tab) => void; onScan: () => void }) {
  const insets = useSafeAreaInsets();
  const item = (id: Tab | 'scan', label: string, icon: (color: string) => React.ReactNode) => {
    const on = id === tab;
    const color = on ? C.accent : C.text;
    return (
      <Pressable
        key={id}
        onPress={() => {
          Haptics.selectionAsync();
          id === 'scan' ? onScan() : onTab(id);
        }}
        style={{ flex: 1, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: on ? 'rgba(0,0,0,0.35)' : 'transparent' }}
      >
        {icon(color)}
        <Text style={{ fontSize: 10, fontWeight: '600', color }}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom - 12, 10), alignItems: 'center' }}>
      <View style={{ width: '90%', maxWidth: 420, borderRadius: 34, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } }}>
        <BlurView
          intensity={50}
          tint="systemChromeMaterialDark"
          style={{ flexDirection: 'row', padding: 4, borderRadius: 34, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(40,40,46,0.55)' }}
        >
          {item('today', 'Today', (c) => <Ionicons name="radio-button-on" size={26} color={c} />)}
          {item('scan', 'Scan', (c) => <ViewfinderIcon size={26} color={c} />)}
          {item('history', 'History', (c) => <Ionicons name="bar-chart" size={24} color={c} />)}
          {item('profile', 'Profile', (c) => <Ionicons name="person-circle" size={27} color={c} />)}
        </BlurView>
      </View>
    </View>
  );
}

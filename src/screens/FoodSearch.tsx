import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { C, kcalString } from '../theme';
import { FOODS, Food } from '../foods';

/** Manual fallback: search the 101 dishes by name. */
export default function FoodSearch({ visible, title, onPick, onClose }: { visible: boolean; title: string; onPick: (f: Food) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return FOODS;
    return FOODS.filter((f) => f.name.toLowerCase().includes(t) || f.label.includes(t.replace(/ /g, '_')));
  }, [q]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose} onDismiss={() => setQ('')}>
      <View style={{ flex: 1, backgroundColor: C.canvas }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 56 }}>
          <Pressable onPress={onClose} style={{ position: 'absolute', left: 16, padding: 4 }}>
            <Text style={{ fontSize: 17, color: C.accent }}>Cancel</Text>
          </Pressable>
          <Text style={{ fontSize: 17, fontWeight: '600', color: C.text }}>{title}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 10, paddingHorizontal: 8, height: 36, borderRadius: 10, backgroundColor: 'rgba(118,118,128,0.24)' }}>
          <Ionicons name="search" size={17} color={C.secondary} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Ramen, tacos, salad…"
            placeholderTextColor={C.secondary}
            style={{ flex: 1, fontSize: 17, color: C.text, marginLeft: 6, padding: 0 }}
            autoCorrect={false}
            clearButtonMode="while-editing"
            keyboardAppearance="dark"
          />
        </View>
        <FlatList
          data={results}
          keyExtractor={(f) => String(f.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 80, gap: 10, paddingHorizontal: 30 }}>
              <Ionicons name="restaurant" size={40} color={C.secondary} />
              <Text style={{ fontSize: 22, fontWeight: '700', color: C.text }}>No match</Text>
              <Text style={{ fontSize: 15, color: C.secondary, textAlign: 'center' }}>NutriVision+ knows 101 dishes for now. Try a similar dish.</Text>
            </View>
          }
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                onPick(item);
              }}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 16,
                paddingVertical: 10,
                backgroundColor: pressed ? C.surfaceHigh : C.surface,
                borderTopLeftRadius: index === 0 ? 12 : 0,
                borderTopRightRadius: index === 0 ? 12 : 0,
                borderBottomLeftRadius: index === results.length - 1 ? 12 : 0,
                borderBottomRightRadius: index === results.length - 1 ? 12 : 0,
                borderBottomWidth: index === results.length - 1 ? 0 : StyleSheet.hairlineWidth,
                borderBottomColor: 'rgba(84,84,88,0.65)',
              })}
            >
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontSize: 17, color: C.text }}>{item.name}</Text>
                <Text style={{ fontSize: 14, color: C.secondary }}>{item.serving}</Text>
              </View>
              <Text style={{ fontSize: 15, fontWeight: '500', color: C.secondary, fontVariant: ['tabular-nums'] }}>{kcalString(item.kcal)} kcal</Text>
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}

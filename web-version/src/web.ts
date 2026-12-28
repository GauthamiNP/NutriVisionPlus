import { Alert, Platform, useWindowDimensions } from 'react-native';

export const isWeb = Platform.OS === 'web';
/** On a wide browser window the app stays a phone-width column. Keep in sync with public/index.html. */
const MAX_WEB_WIDTH = 480;

export function useScreen() {
  const { width, height } = useWindowDimensions();
  return { width: isWeb ? Math.min(width, MAX_WEB_WIDTH) : width, height };
}

/** Asks before doing something destructive. Browsers don't support Alert, so they use their own dialog. */
export function confirmDestructive(title: string, message: string | undefined, action: string, onConfirm: () => void) {
  if (isWeb) {
    if (window.confirm(message ? `${title}\n\n${message}` : `${action} ${title}?`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}

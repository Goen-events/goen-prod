/**
 * Dialogs that work on web too. react-native-web's Alert.alert is an empty stub,
 * so on web we fall back to the browser's alert/confirm.
 */
import { Alert, Platform } from 'react-native';

export type DialogButton = { text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };

export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') {
    globalThis.alert?.(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

/**
 * Ask the user to pick one action. On web, each non-cancel button is offered in turn
 * with confirm(); the first one accepted runs.
 */
export function choose(title: string, buttons: DialogButton[], message?: string) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }
  const actions = buttons.filter((b) => b.style !== 'cancel');
  for (const b of actions) {
    const prompt = actions.length === 1 && message ? `${title}\n\n${message}` : `${title}\n\n${b.text}?`;
    if (globalThis.confirm?.(prompt)) {
      b.onPress?.();
      return;
    }
  }
  buttons.find((b) => b.style === 'cancel')?.onPress?.();
}

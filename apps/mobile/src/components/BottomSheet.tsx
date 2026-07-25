import { ReactNode, useEffect, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { styles } from "../styles";

// Shared bottom-sheet scaffold. Owns the standard Modal + dim backdrop +
// rounded surface + grab handle + optional title, plus the "tap backdrop to
// close / tap sheet to swallow the press" behaviour that every sheet relies on.
//
// - `scroll` wraps the body in the standard form ScrollView (12px gap,
//   keyboard-persisting taps) used by the create/edit forms. Detail sheets with
//   a different scroll config can leave `scroll` off and pass their own
//   ScrollView as children.
// - `showHandle` can be turned off for sheets that render a custom header.
export function BottomSheet({
  visible,
  title,
  onClose,
  children,
  scroll = false,
  showHandle = true,
}: {
  visible: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
  scroll?: boolean;
  showHandle?: boolean;
}) {
  // The sheet's generous `paddingBottom` clears the home indicator / nav bar
  // when the keyboard is closed. Once the keyboard is up the whole sheet is
  // lifted above it, so that padding turns into dead white space between the
  // last field and the keys — collapse it while the keyboard is visible.
  const insets = useSafeAreaInsets();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardOpen(true));
    const hideSub = Keyboard.addListener(hideEvent, () =>
      setKeyboardOpen(false),
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Clear the system nav bar / home indicator when the keyboard is closed;
  // once the keyboard is up it already covers that area, so keep a small gap.
  const sheetPaddingBottom = keyboardOpen ? 16 : Math.max(insets.bottom, 16) + 16;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable style={styles.sheetBackdrop} onPress={onClose}>
          <Pressable
            style={[styles.sheet, { paddingBottom: sheetPaddingBottom }]}
            onPress={() => {}}
          >
            {showHandle ? <View style={styles.sheetHandle} /> : null}
            {title ? <Text style={styles.sheetTitle}>{title}</Text> : null}
            {scroll ? (
              <ScrollView
                contentContainerStyle={{ gap: 12 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {children}
              </ScrollView>
            ) : (
              children
            )}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

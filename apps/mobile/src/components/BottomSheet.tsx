import { ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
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
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.sheetBackdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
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
    </Modal>
  );
}

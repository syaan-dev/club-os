import { Text, TextInput, type TextInputProps } from "react-native";
import { styles, colors } from "../styles";

// Standard labeled text input. Renders the shared `fieldLabel` above a shared
// `input`, centralising the placeholder colour and multiline sizing that were
// previously duplicated across every form. Returns a fragment so the label and
// input stay direct children of the surrounding gap-spaced container, keeping
// layout identical to the hand-rolled pairs it replaces.
//
// Any `TextInputProps` (value, onChangeText, placeholder, keyboardType,
// accessibilityLabel, editable, …) pass straight through. Pass `multiline` for
// the standard multi-line height, and override it per field with `style` (e.g.
// `style={{ minHeight: 80 }}`).
export function FormField({
  label,
  multiline = false,
  style,
  ...inputProps
}: {
  label?: string;
  multiline?: boolean;
} & TextInputProps) {
  return (
    <>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline, style]}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        {...inputProps}
      />
    </>
  );
}

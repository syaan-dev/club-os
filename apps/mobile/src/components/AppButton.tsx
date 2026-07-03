import { Pressable, Text } from "react-native";
import { styles } from "../styles";

type AppButtonVariant = "primary" | "secondary" | "danger";

const VARIANT_STYLES: Record<
  AppButtonVariant,
  { container: keyof typeof styles; text: keyof typeof styles }
> = {
  primary: { container: "button", text: "buttonText" },
  secondary: { container: "inlineButton", text: "inlineButtonText" },
  danger: { container: "dangerButton", text: "dangerButtonText" },
};

export function AppButton({
  label,
  onPress,
  disabled = false,
  variant = "primary",
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: AppButtonVariant;
  accessibilityLabel?: string;
}) {
  const variantStyles = VARIANT_STYLES[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles[variantStyles.container],
        disabled && styles.buttonDisabled,
      ]}
    >
      <Text style={styles[variantStyles.text]}>{label}</Text>
    </Pressable>
  );
}

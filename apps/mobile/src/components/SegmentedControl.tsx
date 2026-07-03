import { Pressable, Text, View } from "react-native";
import { styles } from "../styles";

export type SegmentOption<T> = {
  value: T;
  label: string;
  // Optional count rendered as a pill on the segment; hidden when falsy.
  badge?: number;
};

// Pill-style segmented control shared by the tab switches and in-form toggles.
// `value` is compared with `===`, so string / number / boolean values all work.
export function SegmentedControl<T extends string | number | boolean>({
  options,
  value,
  onChange,
  accessibilityLabelFor,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  // Override the per-segment a11y label; defaults to the segment label.
  accessibilityLabelFor?: (option: SegmentOption<T>) => string;
}) {
  return (
    <View style={styles.segmentRow}>
      {options.map((option) => {
        const active = value === option.value;
        return (
          <Pressable
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            style={[styles.segment, active && styles.segmentActive]}
            accessibilityRole="button"
            accessibilityLabel={
              accessibilityLabelFor
                ? accessibilityLabelFor(option)
                : option.label
            }
          >
            <Text
              style={active ? styles.segmentTextActive : styles.segmentText}
            >
              {option.label}
            </Text>
            {option.badge && option.badge > 0 ? (
              <View style={styles.segmentBadge}>
                <Text style={styles.segmentBadgeText}>
                  {option.badge > 99 ? "99+" : option.badge}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

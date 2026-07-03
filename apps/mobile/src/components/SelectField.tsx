import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { styles } from "../styles";

export type SelectOption<T> = { value: T; label: string };

// Generic "pick one from a list" field. Reuses the DateField trigger styling
// and the shared dropdown menu styles, and owns its own open/close state so
// callers just pass value + options + onChange.
export function SelectField<T extends string | number>({
  value,
  options,
  onChange,
  placeholder = "Select",
  accessibilityLabel,
}: {
  value: T | null;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  accessibilityLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View>
      <Pressable
        style={styles.dateField}
        onPress={() => setOpen((prev) => !prev)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? placeholder}
      >
        <Text style={styles.dateFieldText}>
          {selected?.label ?? placeholder}
        </Text>
        <Text style={styles.dateFieldIcon}>{open ? "\u2303" : "\u2304"}</Text>
      </Pressable>
      {open ? (
        <View style={[styles.dropdownMenu, { marginTop: 6 }]}>
          {options.map((option, index) => {
            const active = option.value === value;
            return (
              <Pressable
                key={String(option.value)}
                onPress={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                style={[
                  styles.dropdownOption,
                  active && styles.dropdownOptionActive,
                  index > 0 && {
                    borderTopWidth: 1,
                    borderTopColor: styles.separator.backgroundColor,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Select ${option.label}`}
              >
                <Text
                  style={[
                    styles.dropdownOptionText,
                    active && styles.dropdownOptionTextActive,
                  ]}
                >
                  {option.label}
                </Text>
                {active ? (
                  <Text style={styles.dropdownOptionCheck}>{"\u2713"}</Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

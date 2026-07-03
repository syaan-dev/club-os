import { Image, Pressable, Text, View } from "react-native";
import { styles } from "../styles";

// Circular tap-to-upload avatar / logo control. The hint reads
// "Uploading…" while busy, "Change <noun>" when an image exists, else
// "Add <noun>".
export function AvatarPicker({
  imageUrl,
  uploading,
  onPress,
  noun,
  accessibilityLabel,
}: {
  imageUrl?: string | null;
  uploading: boolean;
  onPress: () => void;
  noun: string;
  accessibilityLabel: string;
}) {
  return (
    <Pressable
      style={styles.avatarPicker}
      onPress={onPress}
      disabled={uploading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <View style={styles.avatarPickerCircle}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.avatarPickerImage} />
        ) : (
          <Text style={styles.avatarPickerGlyph}>＋</Text>
        )}
      </View>
      <Text style={styles.avatarPickerHint}>
        {uploading ? "Uploading…" : imageUrl ? `Change ${noun}` : `Add ${noun}`}
      </Text>
    </Pressable>
  );
}

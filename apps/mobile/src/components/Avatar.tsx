import { Image, Text, View } from "react-native";
import { styles } from "../styles";
import { initialsFor } from "../lib/initials";

// Circular avatar that shows an image when available, else initials. Variants
// map to the existing per-surface style families and initial-count so visuals
// stay identical:
//   member  → member directory row (two-letter initials)
//   club    → header / club-switch sheet (one-letter initial)
//   clubRow → club list row on home (one-letter initial)
const VARIANTS = {
  member: {
    circle: styles.memberAvatar,
    image: styles.memberAvatarImage,
    text: styles.memberAvatarText,
    letters: 2 as const,
  },
  club: {
    circle: styles.avatar,
    image: styles.avatarImage,
    text: styles.avatarText,
    letters: 1 as const,
  },
  clubRow: {
    circle: styles.clubRowLogo,
    image: styles.clubRowLogoImage,
    text: styles.clubRowLogoText,
    letters: 1 as const,
  },
};

export function Avatar({
  name,
  imageUrl,
  variant = "member",
}: {
  name: string;
  imageUrl?: string | null;
  variant?: keyof typeof VARIANTS;
}) {
  const v = VARIANTS[variant];
  return (
    <View style={v.circle}>
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={v.image} />
      ) : (
        <Text style={v.text}>{initialsFor(name, v.letters)}</Text>
      )}
    </View>
  );
}

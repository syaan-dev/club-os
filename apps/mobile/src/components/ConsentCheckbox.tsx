import { Pressable, Text, View } from "react-native";
import { styles } from "../styles";
import { openPrivacy, openTerms } from "../legal/policies";

// Age + Terms/Privacy consent checkbox shared by the onboarding profile
// screens. Owns only the presentation; the parent holds the checked state.
export function ConsentCheckbox({
  checked,
  onToggle,
}: {
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable
      style={styles.consentRow}
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel="Confirm you are 18 or older and agree to the terms and privacy policy"
    >
      <View style={[styles.consentBox, checked && styles.consentBoxChecked]}>
        {checked ? <Text style={styles.consentTick}>✓</Text> : null}
      </View>
      <Text style={styles.consentText}>
        I confirm I am 18 or older and agree to the{" "}
        <Text style={styles.consentLink} onPress={openTerms}>
          Terms
        </Text>{" "}
        and{" "}
        <Text style={styles.consentLink} onPress={openPrivacy}>
          Privacy Policy
        </Text>
        .
      </Text>
    </Pressable>
  );
}

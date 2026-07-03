import { useState } from "react";
import { Text, View } from "react-native";
import { styles } from "../styles";
import { useProfile, useUi } from "../context/domainHooks";
import { AppButton } from "./AppButton";
import { AvatarPicker } from "./AvatarPicker";
import { ConsentCheckbox } from "./ConsentCheckbox";
import { FormField } from "./FormField";
import { OnboardingShell } from "./OnboardingShell";

// Shared onboarding profile body used by both the create-club owner setup and
// the invited-member onboarding screens. The two flows differ only in heading /
// subtext and the final submit handler, so those are the parameters; everything
// else (avatar, four fields, consent, disabled-button logic) is driven by the
// shared profile domain hook.
export function ProfileForm({
  heading,
  subtext,
  submitLabel,
  onSubmit,
}: {
  heading: string;
  subtext?: string;
  submitLabel: string;
  onSubmit: () => void;
}) {
  const {
    onboardName,
    setOnboardName,
    onboardEmail,
    setOnboardEmail,
    onboardLocation,
    setOnboardLocation,
    onboardSkills,
    setOnboardSkills,
    onboardAvatarUrl,
    uploadingAvatar,
    pickAndUploadAvatar,
  } = useProfile();
  const { loading } = useUi();

  const [agreed, setAgreed] = useState(false);

  return (
    <OnboardingShell showLoading>
      <View style={styles.authCard}>
        <Text style={styles.authHeading}>{heading}</Text>
        {subtext ? <Text style={styles.authSubtext}>{subtext}</Text> : null}
        <AvatarPicker
          imageUrl={onboardAvatarUrl}
          uploading={uploadingAvatar}
          onPress={pickAndUploadAvatar}
          noun="photo"
          accessibilityLabel="Add a profile photo"
        />
        <FormField
          value={onboardName}
          onChangeText={setOnboardName}
          placeholder="Full name"
        />
        <FormField
          value={onboardEmail}
          onChangeText={setOnboardEmail}
          placeholder="Email"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <FormField
          value={onboardLocation}
          onChangeText={setOnboardLocation}
          placeholder="City (optional)"
        />
        <FormField
          value={onboardSkills}
          onChangeText={setOnboardSkills}
          placeholder="Skills or interests (optional)"
        />
        <ConsentCheckbox
          checked={agreed}
          onToggle={() => setAgreed((prev) => !prev)}
        />
        <AppButton
          label={submitLabel}
          onPress={onSubmit}
          disabled={
            loading || !agreed || !onboardName.trim() || !onboardEmail.trim()
          }
        />
      </View>
    </OnboardingShell>
  );
}

import { Text, View } from "react-native";
import { styles } from "../src/styles";
import { useClubs, useUi } from "../src/context/domainHooks";
import { AppButton } from "../src/components/AppButton";
import { AvatarPicker } from "../src/components/AvatarPicker";
import { FormField } from "../src/components/FormField";
import { OnboardingShell } from "../src/components/OnboardingShell";

export default function ClubScreen() {
  const {
    clubName,
    setClubName,
    clubDescription,
    setClubDescription,
    clubLogoUrl,
    uploadingClubLogo,
    pickAndUploadClubLogo,
    createClub,
  } = useClubs();
  const { loading } = useUi();

  return (
    <OnboardingShell showLoading>
      <View style={styles.authCard}>
        <Text style={styles.authHeading}>Create a club</Text>
        <AvatarPicker
          imageUrl={clubLogoUrl}
          uploading={uploadingClubLogo}
          onPress={pickAndUploadClubLogo}
          noun="logo"
          accessibilityLabel="Add a club logo"
        />
        <FormField
          label="Club name"
          value={clubName}
          onChangeText={setClubName}
          placeholder="Club name"
        />
        <FormField
          label="Description"
          value={clubDescription}
          onChangeText={setClubDescription}
          placeholder="What's this club about?"
        />
        <AppButton
          label="Create club"
          onPress={createClub}
          disabled={loading || !clubName.trim() || !clubDescription.trim()}
        />
      </View>
    </OnboardingShell>
  );
}

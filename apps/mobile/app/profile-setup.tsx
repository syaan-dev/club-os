import { useProfile } from "../src/context/domainHooks";
import { ProfileForm } from "../src/components/ProfileForm";

export default function ProfileSetupScreen() {
  const { completeBasicProfile } = useProfile();

  return (
    <ProfileForm
      heading="Complete your profile"
      submitLabel="Save and continue"
      onSubmit={completeBasicProfile}
    />
  );
}

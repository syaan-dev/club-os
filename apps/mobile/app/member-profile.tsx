import { useProfile, useMembers } from "../src/context/domainHooks";
import { ProfileForm } from "../src/components/ProfileForm";

export default function MemberProfileScreen() {
  const { pendingClubName } = useMembers();
  const { completeMemberOnboarding } = useProfile();

  return (
    <ProfileForm
      heading="Join the club"
      subtext={`Invited to ${pendingClubName || "your club"} — complete your profile to continue.`}
      submitLabel="Complete onboarding"
      onSubmit={completeMemberOnboarding}
    />
  );
}

import { Image, Pressable, Text, View } from "react-native";
import { styles } from "../src/styles";
import { useClubs, useMembers, useUi } from "../src/context/domainHooks";
import { AppButton } from "../src/components/AppButton";
import { OnboardingShell } from "../src/components/OnboardingShell";

export default function HomeScreen() {
  const { myClubs, openClub, startCreateClub } = useClubs();
  const { membershipRequests, acceptMembershipRequest, declineInviteFromHome } =
    useMembers();
  const { loading } = useUi();
  const firstClub = myClubs[0];

  const pendingInvites = membershipRequests.filter(
    (request) => request.status === "pending",
  );

  return (
    <OnboardingShell showLoading>
      {myClubs.length === 0 ? (
        <View style={styles.authCard}>
          <View style={styles.authEmptyState}>
            <View style={styles.authEmptyIcon}>
              <Text style={styles.authEmptyIconText}>🎉</Text>
            </View>
            <Text style={styles.authEmptyTitle}>Welcome to Club OS</Text>
            <Text style={styles.authEmptyText}>
              You're not part of any club yet. Create your first club to start
              managing members, dues, and activities — or accept an invitation
              below if someone has invited you.
            </Text>
          </View>
          <AppButton
            label="Create a club"
            onPress={startCreateClub}
            disabled={loading}
          />
        </View>
      ) : (
        <View style={styles.authCard}>
          <View style={styles.authHeaderRow}>
            <Text style={styles.authHeading}>Your clubs</Text>
            <Pressable
              style={styles.authCloseIconButton}
              onPress={() => openClub(firstClub.clubId, firstClub.name)}
              accessibilityRole="button"
              accessibilityLabel="Open members list"
              disabled={loading}
            >
              <Text style={styles.authCloseIconText}>✕</Text>
            </Pressable>
          </View>
          {myClubs.map((club) => (
            <Pressable
              key={club.clubId}
              style={styles.clubRow}
              onPress={() => openClub(club.clubId, club.name)}
              disabled={loading}
            >
              <View style={styles.clubRowLogo}>
                {club.logoUrl ? (
                  <Image
                    source={{ uri: club.logoUrl }}
                    style={styles.clubRowLogoImage}
                  />
                ) : (
                  <Text style={styles.clubRowLogoText}>
                    {club.name.charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>
              <View style={styles.clubRowText}>
                <Text style={styles.memberName}>{club.name}</Text>
                <Text style={styles.memberMeta}>{club.role}</Text>
              </View>
              <Text style={styles.clubChevron}>›</Text>
            </Pressable>
          ))}

          <AppButton
            label="Create a club"
            onPress={startCreateClub}
            disabled={loading}
          />
        </View>
      )}

      {pendingInvites.length > 0 ? (
        <View style={[styles.authCard, { marginTop: 16 }]}>
          <Text style={styles.authHeading}>Club invitations</Text>
          {pendingInvites.map((request) => (
            <View key={request.inviteId} style={styles.inviteRow}>
              <Text style={styles.memberName}>{request.clubName}</Text>
              <View style={styles.rowActions}>
                <AppButton
                  label="Accept invitation"
                  onPress={() => acceptMembershipRequest(request)}
                  disabled={loading}
                />
                <AppButton
                  label="Decline"
                  onPress={() => declineInviteFromHome(request)}
                  disabled={loading}
                />
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </OnboardingShell>
  );
}

import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { styles } from "../../src/styles";
import {
  useClubs,
  useMembers,
  useProfile,
  useAuth,
  useUi,
} from "../../src/context/domainHooks";
import { AppButton } from "../../src/components/AppButton";
import { AvatarPicker } from "../../src/components/AvatarPicker";
import { BottomSheet } from "../../src/components/BottomSheet";
import { FormField } from "../../src/components/FormField";
import { TabScreenShell } from "../../src/components/TabScreenShell";
import { openPrivacy, openTerms } from "../../src/legal/policies";

function SetupRow({
  label,
  meta,
  onPress,
  disabled,
}: {
  label: string;
  meta?: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={styles.setupRow}
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={label}
    >
      <View style={{ flex: 1, paddingRight: 8 }}>
        <Text style={styles.setupRowLabel}>{label}</Text>
        {meta ? <Text style={styles.setupRowMeta}>{meta}</Text> : null}
      </View>
      {onPress ? <Text style={styles.headerChevron}>›</Text> : null}
    </Pressable>
  );
}

export default function SetupScreen() {
  const {
    activeClubName,
    clubName,
    setClubName,
    clubDescription,
    setClubDescription,
    clubLogoUrl,
    uploadingClubLogo,
    pickAndUploadClubLogo,
    loadClubProfile,
    updateClubProfile,
  } = useClubs();
  const { currentRole, leaveClub } = useMembers();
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
    loadMyProfile,
    saveProfile,
    resendEmailVerification,
    emailVerified,
    emailPending,
    profilePhone,
    setProfilePhone,
    phoneOtp,
    setPhoneOtp,
    phoneOtpSent,
    phoneVerified,
    startPhoneVerification,
    confirmPhoneVerification,
  } = useProfile();
  const { logout, requestAccountDeletion } = useAuth();
  const { loading } = useUi();

  const isOwner = currentRole === "Owner";
  // Club profile, roles & permissions and billing are leadership-only.
  const canManageClub =
    currentRole === "Owner" ||
    currentRole === "Treasurer" ||
    currentRole === "Secretary";

  const [clubSheetOpen, setClubSheetOpen] = useState(false);
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);

  const openClubSheet = async () => {
    await loadClubProfile();
    setClubSheetOpen(true);
  };

  const openProfileSheet = async () => {
    await loadMyProfile();
    setProfileSheetOpen(true);
  };

  const onSaveClub = async () => {
    await updateClubProfile(clubName, clubDescription);
    setClubSheetOpen(false);
  };

  const onSaveProfile = async () => {
    await saveProfile();
    setProfileSheetOpen(false);
  };

  const confirmLeave = () => {
    Alert.alert(
      "Leave club",
      `Remove yourself from ${activeClubName || "this club"}? You'll need a new invite to rejoin.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: () => {
            void leaveClub();
          },
        },
      ],
    );
  };

  const showDataRights = () => {
    Alert.alert(
      "Your data & rights",
      "Under India's Digital Personal Data Protection Act, you can request access to, " +
        "correction of, or deletion of your personal data, and withdraw your consent.\n\n" +
        "To make a request or raise a grievance, contact our Grievance Officer:\n" +
        "[Grievance Officer name]\n[grievance@email]",
      [{ text: "OK" }],
    );
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      "Delete account",
      "This starts account deletion and signs you out immediately. You can restore by signing in again within the 30-day grace period.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete account",
          style: "destructive",
          onPress: () => {
            setDeleteSheetOpen(false);
            void requestAccountDeletion(30);
          },
        },
      ],
    );
  };

  return (
    <TabScreenShell>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Club</Text>
        <Text style={styles.memberMeta}>{activeClubName || "No club"}</Text>
        {canManageClub ? (
          <SetupRow
            label="Club profile"
            meta="Name, description"
            onPress={openClubSheet}
          />
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your account</Text>
        <SetupRow
          label={onboardName || "Your profile"}
          meta={onboardEmail || "Edit your details"}
          onPress={openProfileSheet}
        />
        {!isOwner ? (
          <SetupRow
            label="Leave club"
            meta="Remove yourself from this club"
            onPress={confirmLeave}
          />
        ) : null}
        <SetupRow
          label="Delete account"
          meta="How deletion and recovery work"
          onPress={() => setDeleteSheetOpen(true)}
        />
        <AppButton
          label={loading ? "Logging out..." : "Log out"}
          onPress={logout}
          disabled={loading}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Legal</Text>
        <SetupRow
          label="Terms of Service"
          meta="Read our terms"
          onPress={openTerms}
        />
        <SetupRow
          label="Privacy Policy"
          meta="How we handle your data"
          onPress={openPrivacy}
        />
        <SetupRow
          label="Your data & rights"
          meta="Access, delete or raise a grievance"
          onPress={showDataRights}
        />
      </View>

      {/* Club profile sheet (owner only) */}
      <BottomSheet
        visible={clubSheetOpen}
        title="Club profile"
        onClose={() => setClubSheetOpen(false)}
      >
        <AvatarPicker
          imageUrl={clubLogoUrl}
          uploading={uploadingClubLogo}
          onPress={pickAndUploadClubLogo}
          noun="logo"
          accessibilityLabel="Change club logo"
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
          placeholder="What is this club about?"
          style={{ minHeight: 72 }}
          multiline
        />
        <AppButton
          label={loading ? "Saving..." : "Save changes"}
          onPress={onSaveClub}
          disabled={loading || !clubName.trim()}
        />
      </BottomSheet>

      {/* Your profile sheet (any member) */}
      <BottomSheet
        visible={profileSheetOpen}
        title="Your profile"
        onClose={() => setProfileSheetOpen(false)}
      >
        <AvatarPicker
          imageUrl={onboardAvatarUrl}
          uploading={uploadingAvatar}
          onPress={pickAndUploadAvatar}
          noun="photo"
          accessibilityLabel="Change your profile photo"
        />
        <FormField
          label="Name"
          value={onboardName}
          onChangeText={setOnboardName}
          placeholder="Your name"
        />
        <FormField
          label="Email"
          value={onboardEmail}
          onChangeText={setOnboardEmail}
          placeholder="you@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        {onboardEmail.trim().length > 0 ? (
          emailVerified ? (
            <View style={styles.emailStatusRow}>
              <Text style={styles.emailStatusVerified}>✓ Email verified</Text>
            </View>
          ) : (
            <View style={styles.emailStatusRow}>
              <Text style={styles.emailStatusPending}>
                {emailPending
                  ? "Verification pending — check your inbox."
                  : "Email not verified yet."}
              </Text>
              <Pressable
                onPress={resendEmailVerification}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel="Resend verification email"
              >
                <Text style={styles.emailStatusAction}>Resend link</Text>
              </Pressable>
            </View>
          )
        ) : null}
        <FormField
          label="Phone number"
          value={profilePhone}
          onChangeText={setProfilePhone}
          placeholder="+15551234567"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          editable={!phoneOtpSent && !loading}
        />
        {phoneVerified ? (
          <View style={styles.emailStatusRow}>
            <Text style={styles.emailStatusVerified}>✓ Phone verified</Text>
          </View>
        ) : phoneOtpSent ? (
          <>
            <FormField
              label="Verification code"
              value={phoneOtp}
              onChangeText={setPhoneOtp}
              placeholder="6-digit code"
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={6}
              editable={!loading}
            />
            <View style={styles.emailStatusRow}>
              <Text style={styles.emailStatusPending}>
                Enter the code we sent by SMS.
              </Text>
              <Pressable
                onPress={confirmPhoneVerification}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel="Verify phone number"
              >
                <Text style={styles.emailStatusAction}>Verify</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.emailStatusRow}>
            <Text style={styles.emailStatusPending}>
              {profilePhone.trim().length > 0
                ? "Phone not verified yet."
                : "Add a phone to enable SMS login."}
            </Text>
            <Pressable
              onPress={startPhoneVerification}
              disabled={loading || profilePhone.trim().length < 8}
              accessibilityRole="button"
              accessibilityLabel="Send phone verification code"
            >
              <Text style={styles.emailStatusAction}>
                {profilePhone.trim().length > 0 ? "Send code" : "Add phone"}
              </Text>
            </Pressable>
          </View>
        )}
        <FormField
          label="Location (optional)"
          value={onboardLocation}
          onChangeText={setOnboardLocation}
          placeholder="City"
        />
        <FormField
          label="Skills (optional)"
          value={onboardSkills}
          onChangeText={setOnboardSkills}
          placeholder="e.g. accounting, events"
        />
        <AppButton
          label={loading ? "Saving..." : "Save profile"}
          onPress={onSaveProfile}
          disabled={loading || !onboardName.trim() || !onboardEmail.trim()}
        />
      </BottomSheet>

      {/* Delete account sheet */}
      <BottomSheet
        visible={deleteSheetOpen}
        title="Delete account"
        onClose={() => setDeleteSheetOpen(false)}
        scroll
      >
        <Text style={styles.deletionInfoText}>
          Deleting your account signs you out immediately and starts a 30-day
          grace period before anything is permanently removed.
        </Text>
        <Text style={styles.deletionInfoHeading}>Recovering your account</Text>
        <Text style={styles.deletionInfoText}>
          During the grace period you can restore everything by simply signing
          in again — your profile, clubs and history are kept intact.
        </Text>
        <Text style={styles.deletionInfoHeading}>After the grace period</Text>
        <Text style={styles.deletionInfoText}>
          Once the 30 days pass, your account and personal data are permanently
          deleted and can no longer be recovered.
        </Text>
        <AppButton
          label={loading ? "Submitting..." : "Delete account"}
          onPress={confirmDeleteAccount}
          disabled={loading}
          variant="danger"
          accessibilityLabel="Delete account"
        />
      </BottomSheet>
    </TabScreenShell>
  );
}

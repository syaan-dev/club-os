import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { styles, colors } from "../src/styles";
import { useProfile, useUi } from "../src/context/domainHooks";
import { AppButton } from "../src/components/AppButton";
import { FormField } from "../src/components/FormField";
import { Logo } from "../src/components/Logo";

// Optional post-registration step: an email-registered user can link and verify
// a phone number so they can later sign in with phone OTP too. Skippable — the
// user can add it later from Setup → Your profile.
export default function PhoneVerifyScreen() {
  const {
    profilePhone,
    setProfilePhone,
    phoneOtp,
    setPhoneOtp,
    phoneOtpSent,
    startPhoneVerification,
    submitPhoneVerification,
    skipPhoneVerification,
  } = useProfile();
  const { loading } = useUi();

  const submitDisabled = phoneOtpSent
    ? loading || phoneOtp.length < 6
    : loading || profilePhone.trim().length < 8;

  return (
    <SafeAreaView style={styles.authSafe}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.authScroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.authLogoWrap}>
            <Logo size={76} />
          </View>

          <View style={styles.authCard}>
            <Text style={styles.authHeading}>
              {phoneOtpSent ? "Enter code" : "Add your phone"}
            </Text>
            <Text style={styles.authSubtext}>
              {phoneOtpSent
                ? `We sent a 6-digit code to ${profilePhone}.`
                : "Verify a phone number so you can also sign in with SMS later. You can skip this and add it anytime from your profile."}
            </Text>

            {!phoneOtpSent ? (
              <>
                <FormField
                  label="Phone number"
                  value={profilePhone}
                  onChangeText={setProfilePhone}
                  placeholder="Phone number"
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  textContentType="telephoneNumber"
                  returnKeyType="done"
                  editable={!loading}
                />
                <Text style={styles.authInfoNote}>
                  Club invitations will be shown only after your phone number is
                  verified.
                </Text>
              </>
            ) : (
              <FormField
                label="Verification code"
                value={phoneOtp}
                onChangeText={setPhoneOtp}
                placeholder="6-digit code"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                maxLength={6}
                autoFocus
                editable={!loading}
              />
            )}

            <AppButton
              label={phoneOtpSent ? "Verify and continue" : "Send code"}
              onPress={
                phoneOtpSent ? submitPhoneVerification : startPhoneVerification
              }
              disabled={submitDisabled}
            />

            <Pressable
              onPress={skipPhoneVerification}
              disabled={loading}
              style={{ alignItems: "center", paddingVertical: 4 }}
            >
              <Text style={styles.inviteLinkText}>Skip for now</Text>
            </Pressable>

            {loading ? <ActivityIndicator color={colors.accent} /> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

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
import { useAuth } from "../src/context/domainHooks";
import { AppButton } from "../src/components/AppButton";
import { FormField } from "../src/components/FormField";
import { Logo } from "../src/components/Logo";
import { openPrivacy, openTerms } from "../src/legal/policies";

export default function OtpScreen() {
  const {
    phone,
    setPhone,
    email,
    setEmail,
    authMethod,
    setAuthMethod,
    otp,
    setOtp,
    otpSent,
    pendingAccountDeletion,
    loading,
    sendOtp,
    verifyOtpAndContinue,
    cancelAccountDeletion,
  } = useAuth();

  const isEmail = authMethod === "email";
  const identifierValid = isEmail ? email.trim().length > 3 : phone.length >= 8;
  const submitDisabled =
    loading || !identifierValid || (otpSent && otp.length < 6);
  const graceEndsAtText = pendingAccountDeletion
    ? new Date(pendingAccountDeletion.graceEndsAt).toLocaleDateString()
    : "";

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
            {pendingAccountDeletion ? (
              <>
                <Text style={styles.authHeading}>Deletion scheduled</Text>
                <Text style={styles.authSubtext}>
                  Your account is scheduled for deletion on {graceEndsAtText}.
                  Restore now to keep your account and continue using Club OS.
                </Text>
                <AppButton
                  label={loading ? "Restoring..." : "Restore account"}
                  onPress={cancelAccountDeletion}
                  disabled={loading}
                />
              </>
            ) : (
              <>
                <Text style={styles.authHeading}>
                  {otpSent ? "Enter code" : "Sign in"}
                </Text>
                <Text style={styles.authSubtext}>
                  {otpSent
                    ? `We sent a 6-digit code to ${isEmail ? email : phone}.`
                    : isEmail
                      ? "Enter your email to receive a one-time code."
                      : "Enter your phone number to receive a one-time code."}
                </Text>

                {!otpSent ? (
                  <>
                    <View style={styles.authMethodToggle}>
                      <Pressable
                        onPress={() => setAuthMethod("phone")}
                        disabled={loading}
                        style={[
                          styles.authMethodOption,
                          !isEmail && styles.authMethodOptionActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.authMethodLabel,
                            !isEmail && styles.authMethodLabelActive,
                          ]}
                        >
                          Phone
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setAuthMethod("email")}
                        disabled={loading}
                        style={[
                          styles.authMethodOption,
                          isEmail && styles.authMethodOptionActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.authMethodLabel,
                            isEmail && styles.authMethodLabelActive,
                          ]}
                        >
                          Email
                        </Text>
                      </Pressable>
                    </View>

                    {isEmail ? (
                      <FormField
                        label="Email address"
                        value={email}
                        onChangeText={setEmail}
                        placeholder="Email address"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoComplete="email"
                        textContentType="emailAddress"
                        returnKeyType="done"
                        editable={!loading}
                      />
                    ) : (
                      <FormField
                        label="Phone number"
                        value={phone}
                        onChangeText={setPhone}
                        placeholder="Phone number"
                        keyboardType="phone-pad"
                        autoComplete="tel"
                        textContentType="telephoneNumber"
                        returnKeyType="done"
                        editable={!loading}
                      />
                    )}
                  </>
                ) : (
                  <>
                    <FormField
                      label="Verification code"
                      value={otp}
                      onChangeText={setOtp}
                      placeholder="6-digit OTP"
                      keyboardType="number-pad"
                      autoComplete="one-time-code"
                      textContentType="oneTimeCode"
                      maxLength={6}
                      autoFocus
                      editable={!loading}
                    />
                  </>
                )}

                <AppButton
                  label={otpSent ? "Verify and continue" : "Send OTP"}
                  onPress={otpSent ? verifyOtpAndContinue : sendOtp}
                  disabled={submitDisabled}
                />

                {otpSent ? (
                  <Pressable
                    onPress={sendOtp}
                    disabled={loading}
                    style={{ alignItems: "center", paddingVertical: 4 }}
                  >
                    <Text style={styles.inviteLinkText}>Resend code</Text>
                  </Pressable>
                ) : null}
              </>
            )}

            {loading ? <ActivityIndicator color={colors.accent} /> : null}
          </View>

          <Text style={styles.authFooter}>
            By continuing you agree to our{" "}
            <Text style={styles.consentLink} onPress={openTerms}>
              Terms
            </Text>{" "}
            and{" "}
            <Text style={styles.consentLink} onPress={openPrivacy}>
              Privacy Policy
            </Text>
            .
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

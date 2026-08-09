// Profile-domain mutations for the signed-in member's own account: saving the
// editable profile fields (with email-verification handling), resending the
// email-confirmation link, and uploading an avatar. Extracted from
// ClubOsContext so the provider stays lean.
//
// State + loaders remain owned by the provider; this hook receives them (plus
// the toast/loading helpers) as `deps` and returns the action callbacks.

import * as ImagePicker from "expo-image-picker";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "../../lib/supabase";
import { emailRedirectUrl } from "../lib/email";
import { isValidEmail, isValidPhone, normalizePhone } from "../lib/format";

type ProfileActionsDeps = {
  clubId: string;
  currentMemberId: string;
  session: Session | null;
  onboardName: string;
  onboardEmail: string;
  onboardLocation: string;
  onboardSkills: string;
  onboardAvatarUrl: string;
  profilePhone: string;
  phoneOtp: string;
  setOnboardAvatarUrl: (value: string) => void;
  setUploadingAvatar: (value: boolean) => void;
  setPhoneOtpSent: (value: boolean) => void;
  setSession: (value: Session | null) => void;
  setErrorText: (message: string) => void;
  setInfoText: (message: string) => void;
  setLoading: (value: boolean) => void;
  loadMembers: (clubId: string) => Promise<void>;
};

export function useProfileActions(deps: ProfileActionsDeps) {
  const {
    clubId,
    currentMemberId,
    session,
    onboardName,
    onboardEmail,
    onboardLocation,
    onboardSkills,
    onboardAvatarUrl,
    profilePhone,
    phoneOtp,
    setOnboardAvatarUrl,
    setUploadingAvatar,
    setPhoneOtpSent,
    setSession,
    setErrorText,
    setInfoText,
    setLoading,
    loadMembers,
  } = deps;

  const saveProfile = async () => {
    setErrorText("");
    setInfoText("");

    const trimmedName = onboardName.trim();
    const trimmedEmail = onboardEmail.trim().toLowerCase();

    if (!trimmedName || !trimmedEmail) {
      setErrorText("Name and email are required.");
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      setErrorText("Enter a valid email address.");
      return;
    }

    setLoading(true);
    const needsEmailVerify =
      trimmedEmail !== (session?.user?.email ?? "").toLowerCase();
    const { error } = await supabase.auth.updateUser(
      {
        ...(needsEmailVerify ? { email: trimmedEmail } : {}),
        data: {
          full_name: trimmedName,
          member_email: trimmedEmail,
          location: onboardLocation.trim() || null,
          skills: onboardSkills.trim() || null,
          avatar_url: onboardAvatarUrl || null,
        },
      },
      needsEmailVerify ? { emailRedirectTo: emailRedirectUrl() } : undefined,
    );

    if (error) {
      setLoading(false);
      setErrorText(error.message);
      return;
    }

    // Best-effort sync of the directory row. Owners/treasurers can write any
    // member row; a plain member's own-row write is blocked by RLS, so we
    // ignore that failure rather than surfacing a confusing error.
    if (clubId && currentMemberId) {
      const { error: syncError } = await supabase
        .from("members")
        .update({
          name: trimmedName,
          email: trimmedEmail,
          location: onboardLocation.trim() || null,
          skills: onboardSkills.trim() || null,
          avatar_url: onboardAvatarUrl || null,
        })
        .eq("id", currentMemberId);
      if (!syncError) {
        await loadMembers(clubId);
      }
    }

    setLoading(false);
    setInfoText(
      needsEmailVerify
        ? `Profile updated. We sent a verification link to ${trimmedEmail}.`
        : "Profile updated.",
    );
  };

  // Re-sends the email-confirmation link for the address currently on file so
  // the member can prove ownership. Re-issuing the email change via updateUser
  // triggers Supabase to deliver a fresh confirmation link.
  const resendEmailVerification = async () => {
    setErrorText("");
    setInfoText("");
    const trimmedEmail = onboardEmail.trim().toLowerCase();
    if (!trimmedEmail) {
      setErrorText("Add an email address first.");
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      setErrorText("Enter a valid email address.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser(
      { email: trimmedEmail },
      { emailRedirectTo: emailRedirectUrl() },
    );
    setLoading(false);

    if (error) {
      setErrorText(error.message);
      return;
    }
    setInfoText(`Verification link sent to ${trimmedEmail}.`);
  };

  // Attaches a phone number to the CURRENT auth account (not a separate
  // sign-in). updateUser sends an SMS OTP; confirmPhoneVerification then
  // verifies it with type 'phone_change', so the phone becomes an identity on
  // the same user and can later be used for phone-OTP login.
  const startPhoneVerification = async () => {
    setErrorText("");
    setInfoText("");
    const normalizedPhone = normalizePhone(profilePhone);
    if (!isValidPhone(normalizedPhone)) {
      setErrorText("Enter a valid phone number with country code.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({
      phone: normalizedPhone,
    });
    setLoading(false);

    if (error) {
      setErrorText(
        error.message.toLowerCase().includes("already")
          ? "That phone number is already linked to another account."
          : error.message,
      );
      return;
    }

    setPhoneOtpSent(true);
    setInfoText(`Code sent to ${normalizedPhone}. Enter it to verify.`);
  };

  const confirmPhoneVerification = async (): Promise<boolean> => {
    setErrorText("");
    setInfoText("");
    if (phoneOtp.trim().length < 6) {
      setErrorText("Enter the 6-digit code.");
      return false;
    }

    const normalizedPhone = normalizePhone(profilePhone);
    setLoading(true);
    const {
      data: { session: verifiedSession },
      error,
    } = await supabase.auth.verifyOtp({
      phone: normalizedPhone,
      token: phoneOtp.trim(),
      type: "phone_change",
    });

    if (error) {
      setLoading(false);
      setErrorText(error.message);
      return false;
    }

    if (verifiedSession) {
      setSession(verifiedSession);
    }

    // Best-effort sync of the directory row so the member is reachable by phone.
    // A plain member's own-row write is blocked by RLS; ignore that failure.
    if (clubId && currentMemberId) {
      const { error: syncError } = await supabase
        .from("members")
        .update({ phone: normalizedPhone })
        .eq("id", currentMemberId);
      if (!syncError) {
        await loadMembers(clubId);
      }
    }

    setPhoneOtpSent(false);
    setLoading(false);
    setInfoText("Phone number verified.");
    return true;
  };

  // Lets a user pick an image from their library and uploads it to the public
  // `avatars` storage bucket under a folder named after their auth uid. The
  // resulting public URL is stored on the auth account (user-global) and
  // best-effort synced onto the current club's member row so the directory can
  // render it. The image is decoded from base64 (Expo gives us this directly)
  // into bytes for the storage upload — no extra native module needed.
  const pickAndUploadAvatar = async () => {
    setErrorText("");

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorText("Photo access is needed to set a profile picture.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset?.base64) {
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user?.id) {
      setErrorText("Session not found. Please login again.");
      return;
    }

    setUploadingAvatar(true);

    // Decode base64 -> bytes (atob is available in the RN/Hermes runtime).
    const binary = atob(asset.base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }

    const path = `${user.id}/avatar.jpg`;
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, bytes, { contentType: "image/jpeg", upsert: true });

    if (uploadError) {
      setUploadingAvatar(false);
      setErrorText(uploadError.message);
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("avatars").getPublicUrl(path);
    // Cache-bust so a replaced photo shows immediately (same path, new bytes).
    const versionedUrl = `${publicUrl}?v=${Date.now()}`;

    await supabase.auth.updateUser({ data: { avatar_url: versionedUrl } });
    if (clubId && currentMemberId) {
      const { error: syncError } = await supabase
        .from("members")
        .update({ avatar_url: versionedUrl })
        .eq("id", currentMemberId);
      if (!syncError) {
        await loadMembers(clubId);
      }
    }

    setOnboardAvatarUrl(versionedUrl);
    setUploadingAvatar(false);
    setInfoText("Profile photo updated.");
  };

  return {
    saveProfile,
    resendEmailVerification,
    pickAndUploadAvatar,
    startPhoneVerification,
    confirmPhoneVerification,
  };
}

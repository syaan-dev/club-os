import { useMemo, useState } from "react";
import { Image, Pressable, Text, TextInput, View } from "react-native";
import { styles, colors } from "../src/styles";
import { useClubs, useUi } from "../src/context/domainHooks";
import { AppButton } from "../src/components/AppButton";
import { OnboardingShell } from "../src/components/OnboardingShell";
import { supabase } from "../lib/supabase";

const INDIA_STATE_OPTIONS = [
  { code: "AN", name: "Andaman and Nicobar Islands" },
  { code: "AP", name: "Andhra Pradesh" },
  { code: "AR", name: "Arunachal Pradesh" },
  { code: "AS", name: "Assam" },
  { code: "BR", name: "Bihar" },
  { code: "CH", name: "Chandigarh" },
  { code: "CG", name: "Chhattisgarh" },
  { code: "DN", name: "Dadra and Nagar Haveli and Daman and Diu" },
  { code: "DL", name: "Delhi" },
  { code: "GA", name: "Goa" },
  { code: "GJ", name: "Gujarat" },
  { code: "HR", name: "Haryana" },
  { code: "HP", name: "Himachal Pradesh" },
  { code: "JH", name: "Jharkhand" },
  { code: "JK", name: "Jammu and Kashmir" },
  { code: "KA", name: "Karnataka" },
  { code: "KL", name: "Kerala" },
  { code: "LA", name: "Ladakh" },
  { code: "LD", name: "Lakshadweep" },
  { code: "MH", name: "Maharashtra" },
  { code: "ML", name: "Meghalaya" },
  { code: "MN", name: "Manipur" },
  { code: "MP", name: "Madhya Pradesh" },
  { code: "MZ", name: "Mizoram" },
  { code: "NL", name: "Nagaland" },
  { code: "OR", name: "Odisha" },
  { code: "PB", name: "Punjab" },
  { code: "PY", name: "Puducherry" },
  { code: "RJ", name: "Rajasthan" },
  { code: "SK", name: "Sikkim" },
  { code: "TN", name: "Tamil Nadu" },
  { code: "TR", name: "Tripura" },
  { code: "TS", name: "Telangana" },
  { code: "UK", name: "Uttarakhand" },
  { code: "UP", name: "Uttar Pradesh" },
  { code: "WB", name: "West Bengal" },
] as const;

const PURPOSE_OPTIONS = [
  { value: "community", label: "Community" },
  { value: "sports", label: "Sports" },
  { value: "cultural", label: "Cultural" },
  { value: "charitable", label: "Charitable" },
  { value: "education", label: "Education" },
  { value: "professional", label: "Professional" },
] as const;

const OPERATING_MODEL_OPTIONS = [
  { value: "informal", label: "Informal setup" },
  { value: "nonprofit", label: "Registered non-profit" },
] as const;

type PurposeValue = (typeof PURPOSE_OPTIONS)[number]["value"];
type OperatingModelValue = (typeof OPERATING_MODEL_OPTIONS)[number]["value"];

type GuidanceRecommendation = {
  code: string;
  name: string;
  description: string;
  departmentName: string;
  score: number;
  reasons: string[];
  documents: Array<{ name: string; details: string | null }>;
};

type GuidanceResponse = {
  stateName: string;
  recommendations: GuidanceRecommendation[];
  disclaimer: string;
};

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
  const [stateCode, setStateCode] =
    useState<(typeof INDIA_STATE_OPTIONS)[number]["code"]>("KA");
  const [purpose, setPurpose] = useState<PurposeValue>("community");
  const [operatingModel, setOperatingModel] =
    useState<OperatingModelValue>("nonprofit");
  const [guidanceLoading, setGuidanceLoading] = useState(false);
  const [guidanceError, setGuidanceError] = useState("");
  const [guidance, setGuidance] = useState<GuidanceResponse | null>(null);
  const [selectedRecommendationCode, setSelectedRecommendationCode] =
    useState<string>("");

  const selectedState = INDIA_STATE_OPTIONS.find(
    (state) => state.code === stateCode,
  );
  const activeRecommendation = useMemo(
    () =>
      guidance?.recommendations.find(
        (recommendation) => recommendation.code === selectedRecommendationCode,
      ) ??
      guidance?.recommendations[0] ??
      null,
    [guidance, selectedRecommendationCode],
  );

  const loadGuidance = async () => {
    setGuidanceError("");
    setGuidance(null);
    setSelectedRecommendationCode("");
    setGuidanceLoading(true);

    const { data, error } = await supabase.functions.invoke(
      "club-registration-guidance",
      {
        body: {
          stateCode,
          purpose,
          operatingModel,
        },
      },
    );
    setGuidanceLoading(false);

    if (error) {
      setGuidanceError(error.message);
      return;
    }

    const parsed = data as GuidanceResponse | null;
    if (!parsed || !Array.isArray(parsed.recommendations)) {
      setGuidanceError("Could not load registration guidance right now.");
      return;
    }

    setGuidance(parsed);
    if (parsed.recommendations[0]) {
      setSelectedRecommendationCode(parsed.recommendations[0].code);
    }
  };

  return (
    <OnboardingShell showLoading>
      <View style={styles.authCard}>
        <Text style={styles.authHeading}>Create a club</Text>
        <Pressable
          style={styles.avatarPicker}
          onPress={pickAndUploadClubLogo}
          disabled={uploadingClubLogo}
          accessibilityRole="button"
          accessibilityLabel="Add a club logo"
        >
          <View style={styles.avatarPickerCircle}>
            {clubLogoUrl ? (
              <Image
                source={{ uri: clubLogoUrl }}
                style={styles.avatarPickerImage}
              />
            ) : (
              <Text style={styles.avatarPickerGlyph}>＋</Text>
            )}
          </View>
          <Text style={styles.avatarPickerHint}>
            {uploadingClubLogo
              ? "Uploading…"
              : clubLogoUrl
                ? "Change logo"
                : "Add logo"}
          </Text>
        </Pressable>
        <Text style={styles.inputLabel}>Club name</Text>
        <TextInput
          value={clubName}
          onChangeText={setClubName}
          placeholder="Club name"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />
        <Text style={styles.inputLabel}>Description</Text>
        <TextInput
          value={clubDescription}
          onChangeText={setClubDescription}
          placeholder="What's this club about?"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />
        <View style={styles.guidanceCard}>
          <Text style={styles.guidanceHeading}>
            Registration guidance (India)
          </Text>
          <Text style={styles.guidanceSubtext}>
            Use this to understand which club structure fits your goal and which
            documents you may need to submit.
          </Text>
          <Text style={styles.inputLabel}>State / UT</Text>
          <View style={styles.guidanceChipRow}>
            {INDIA_STATE_OPTIONS.map((state) => (
              <Pressable
                key={state.code}
                style={[
                  styles.guidanceChip,
                  state.code === stateCode && styles.guidanceChipActive,
                ]}
                onPress={() => setStateCode(state.code)}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.guidanceChipText,
                    state.code === stateCode && styles.guidanceChipTextActive,
                  ]}
                >
                  {state.code}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.guidanceStateHint}>
            Selected: {selectedState?.name ?? stateCode}
          </Text>

          <Text style={styles.inputLabel}>Club purpose</Text>
          <View style={styles.guidanceOptionRow}>
            {PURPOSE_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                style={[
                  styles.guidanceOption,
                  option.value === purpose && styles.guidanceOptionActive,
                ]}
                onPress={() => setPurpose(option.value)}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.guidanceOptionText,
                    option.value === purpose && styles.guidanceOptionTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.inputLabel}>Operating model</Text>
          <View style={styles.guidanceOptionRow}>
            {OPERATING_MODEL_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                style={[
                  styles.guidanceOption,
                  option.value === operatingModel &&
                    styles.guidanceOptionActive,
                ]}
                onPress={() => setOperatingModel(option.value)}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.guidanceOptionText,
                    option.value === operatingModel &&
                      styles.guidanceOptionTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <AppButton
            label={
              guidanceLoading ? "Loading guidance…" : "Show legal guidance"
            }
            onPress={loadGuidance}
            disabled={guidanceLoading || loading}
          />

          {guidanceError ? (
            <Text style={styles.guidanceErrorText}>{guidanceError}</Text>
          ) : null}

          {guidance?.recommendations?.length ? (
            <View style={styles.guidanceResultCard}>
              <Text style={styles.guidanceResultTitle}>
                Best-fit structures for {guidance.stateName}
              </Text>

              <View style={styles.guidanceOptionRow}>
                {guidance.recommendations.map((recommendation) => (
                  <Pressable
                    key={recommendation.code}
                    style={[
                      styles.guidanceOption,
                      recommendation.code === activeRecommendation?.code &&
                        styles.guidanceOptionActive,
                    ]}
                    onPress={() =>
                      setSelectedRecommendationCode(recommendation.code)
                    }
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        styles.guidanceOptionText,
                        recommendation.code === activeRecommendation?.code &&
                          styles.guidanceOptionTextActive,
                      ]}
                    >
                      {recommendation.name}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {activeRecommendation ? (
                <View style={{ gap: 8 }}>
                  <Text style={styles.guidanceDepartmentText}>
                    Department: {activeRecommendation.departmentName}
                  </Text>
                  <Text style={styles.authSubtext}>
                    {activeRecommendation.description}
                  </Text>
                  {activeRecommendation.reasons.map((reason) => (
                    <Text key={reason} style={styles.guidanceBulletText}>
                      • {reason}
                    </Text>
                  ))}
                  <Text style={styles.inputLabel}>Required documents</Text>
                  {activeRecommendation.documents.map((document) => (
                    <View key={document.name} style={{ gap: 2 }}>
                      <Text style={styles.guidanceDocumentName}>
                        • {document.name}
                      </Text>
                      {document.details ? (
                        <Text style={styles.guidanceDocumentMeta}>
                          {document.details}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : null}

              <Text style={styles.guidanceDisclaimerText}>
                {guidance.disclaimer}
              </Text>
            </View>
          ) : null}
        </View>
        <AppButton
          label="Create club"
          onPress={createClub}
          disabled={loading || !clubName.trim() || !clubDescription.trim()}
        />
      </View>
    </OnboardingShell>
  );
}

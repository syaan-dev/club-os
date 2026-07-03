import { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { styles, colors } from "../src/styles";
import { useClubs, useUi } from "../src/context/domainHooks";
import { AppButton } from "../src/components/AppButton";
import { OnboardingShell } from "../src/components/OnboardingShell";
import { DEFAULT_REGISTRATION_MARKET } from "../src/data/registrationMarkets";
import { supabase } from "../lib/supabase";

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
  const registrationMarket = DEFAULT_REGISTRATION_MARKET;
  const {
    clubName,
    setClubName,
    clubDescription,
    setClubDescription,
    clubLogoUrl,
    uploadingClubLogo,
    pickAndUploadClubLogo,
    createClub,
    goHome,
  } = useClubs();
  const { loading } = useUi();
  const [stateCode, setStateCode] = useState<string>(
    registrationMarket.defaultStateCode,
  );
  const [purpose, setPurpose] = useState<PurposeValue>("community");
  const [operatingModel, setOperatingModel] =
    useState<OperatingModelValue>("nonprofit");
  const [guidanceLoading, setGuidanceLoading] = useState(false);
  const [guidanceError, setGuidanceError] = useState("");
  const [guidance, setGuidance] = useState<GuidanceResponse | null>(null);
  const [stateDropdownOpen, setStateDropdownOpen] = useState(false);
  const [selectedRecommendationCode, setSelectedRecommendationCode] =
    useState<string>("");

  const selectedState = registrationMarket.states.find(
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
        <View style={styles.authHeaderRow}>
          <Text style={styles.authHeading}>Create a club</Text>          
        </View>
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
            {registrationMarket.guidanceTitle} ({registrationMarket.countryName}
            )
          </Text>
          <Text style={styles.guidanceSubtext}>
            Use this to understand which club structure fits your goal and which
            documents you may need to submit.
          </Text>
          <Text style={styles.inputLabel}>
            {registrationMarket.regionLabel}
          </Text>
          <Pressable
            style={styles.dateField}
            onPress={() => setStateDropdownOpen((current) => !current)}
            accessibilityRole="button"
          >
            <Text style={styles.dateFieldText}>
              {selectedState?.name ?? stateCode}
            </Text>
            <Text style={styles.dateFieldIcon}>
              {stateDropdownOpen ? "⌃" : "⌄"}
            </Text>
          </Pressable>
          {stateDropdownOpen ? (
            <View style={[styles.dropdownMenu, { marginTop: 6 }]}>
              <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled>
                {registrationMarket.states.map((state, index) => {
                  const active = state.code === stateCode;
                  return (
                    <Pressable
                      key={state.code}
                      style={[
                        styles.dropdownOption,
                        active && styles.dropdownOptionActive,
                        index > 0 && {
                          borderTopWidth: 1,
                          borderTopColor: styles.separator.backgroundColor,
                        },
                      ]}
                      onPress={() => {
                        setStateCode(state.code);
                        setStateDropdownOpen(false);
                      }}
                      accessibilityRole="button"
                    >
                      <Text
                        style={[
                          styles.dropdownOptionText,
                          active && styles.dropdownOptionTextActive,
                        ]}
                      >
                        {state.name} ({state.code})
                      </Text>
                      {active ? (
                        <Text style={styles.dropdownOptionCheck}>{"✓"}</Text>
                      ) : null}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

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

import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";
import { styles } from "../../styles";
import { useDues } from "../../context/domainHooks";
import { useUi } from "../../context/domainHooks";
import type { DuesFrequency, DuesPlan } from "../../types";
import { AppButton } from "../AppButton";
import { BottomSheet } from "../BottomSheet";
import { DateField } from "../DateField";
import { FormField } from "../FormField";
import { SegmentedControl } from "../SegmentedControl";
import { FREQUENCIES, frequencyLabel } from "./format";

// Create / edit a dues plan (leadership only). Owns its own form state and
// commits through the dues domain hook; the parent only toggles visibility.
export function PlanFormModal({
  visible,
  editingPlan,
  onClose,
}: {
  visible: boolean;
  editingPlan: DuesPlan | null;
  onClose: () => void;
}) {
  const { createDuesPlan, updateDuesPlan, setDuesPlanActive } = useDues();
  const { loading } = useUi();

  const [planName, setPlanName] = useState("");
  const [planAmount, setPlanAmount] = useState("");
  const [planFrequency, setPlanFrequency] = useState<DuesFrequency>("monthly");
  const [planGraceDays, setPlanGraceDays] = useState("3");
  const [planAutoGenerate, setPlanAutoGenerate] = useState(false);
  const [planStartDate, setPlanStartDate] = useState("");

  // Re-seed the form whenever the sheet opens, from the plan being edited.
  useEffect(() => {
    if (!visible) {
      return;
    }
    if (editingPlan) {
      setPlanName(editingPlan.name);
      setPlanAmount(String(editingPlan.amount));
      setPlanFrequency(editingPlan.frequency);
      setPlanGraceDays(String(editingPlan.graceDays));
      setPlanAutoGenerate(editingPlan.autoGenerate);
      setPlanStartDate(editingPlan.startDate ?? "");
    } else {
      setPlanName("");
      setPlanAmount("");
      setPlanFrequency("monthly");
      setPlanGraceDays("3");
      setPlanAutoGenerate(false);
      setPlanStartDate("");
    }
  }, [visible, editingPlan]);

  const onSubmit = async () => {
    const payload = {
      name: planName,
      amount: Number(planAmount),
      frequency: planFrequency,
      graceDays: Number(planGraceDays),
      autoGenerate: planAutoGenerate,
      startDate: planStartDate,
    };
    if (editingPlan) {
      await updateDuesPlan(editingPlan.id, payload);
    } else {
      await createDuesPlan(payload);
    }
    onClose();
  };

  // Archiving stops all future billing but keeps cycles and history intact, so
  // confirm before flipping the plan inactive.
  const confirmArchive = () => {
    if (!editingPlan) {
      return;
    }
    Alert.alert(
      "Archive plan",
      `Stop billing for ${editingPlan.name}? Existing dues and history stay intact, and you can reactivate it later.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Archive",
          style: "destructive",
          onPress: () => {
            void setDuesPlanActive(editingPlan.id, false);
            onClose();
          },
        },
      ],
    );
  };

  const confirmReactivate = () => {
    if (!editingPlan) {
      return;
    }
    Alert.alert(
      "Reactivate plan",
      `Resume ${editingPlan.name}? It will appear in the plan list and can bill members again.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reactivate",
          onPress: () => {
            void setDuesPlanActive(editingPlan.id, true);
            onClose();
          },
        },
      ],
    );
  };

  return (
    <BottomSheet
      visible={visible}
      title={editingPlan ? "Edit dues plan" : "New dues plan"}
      onClose={onClose}
      scroll
    >
      <FormField
        label="Plan name"
        placeholder="Monthly Membership"
        value={planName}
        onChangeText={setPlanName}
        accessibilityLabel="Plan name"
      />

      <FormField
        label="Amount (INR)"
        placeholder="1000"
        keyboardType="numeric"
        value={planAmount}
        onChangeText={setPlanAmount}
        accessibilityLabel="Plan amount"
      />

      <Text style={styles.fieldLabel}>Frequency</Text>
      <SegmentedControl
        value={planFrequency}
        onChange={setPlanFrequency}
        accessibilityLabelFor={(option) => `Frequency ${option.label}`}
        options={FREQUENCIES}
      />

      <FormField
        label="Grace days"
        placeholder="3"
        keyboardType="numeric"
        value={planGraceDays}
        onChangeText={setPlanGraceDays}
        accessibilityLabel="Grace days"
      />

      <Text style={styles.fieldLabel}>Auto-billing</Text>
      <SegmentedControl
        value={planAutoGenerate}
        onChange={setPlanAutoGenerate}
        accessibilityLabelFor={(option) => `Auto billing ${option.label}`}
        options={[
          { value: false, label: "Manual only" },
          { value: true, label: "Auto-generate" },
        ]}
      />

      {planAutoGenerate ? (
        <>
          <Text style={styles.fieldLabel}>Start date</Text>
          <DateField
            value={planStartDate}
            onChange={setPlanStartDate}
            placeholder="Pick a start date"
            accessibilityLabel="Auto billing start date"
          />
          <Text style={styles.memberMeta}>
            Cycles roll forward from this date every{" "}
            {frequencyLabel(planFrequency).toLowerCase()} period and bill all
            active members automatically.
          </Text>
        </>
      ) : null}

      <AppButton
        label={
          loading ? "Saving..." : editingPlan ? "Save plan" : "Create dues plan"
        }
        onPress={onSubmit}
        disabled={loading}
      />

      {editingPlan ? (
        <>
          <View style={styles.separator} />
          {editingPlan.isActive ? (
            <>
              <AppButton
                variant="danger"
                label="Archive plan"
                onPress={confirmArchive}
                disabled={loading}
                accessibilityLabel={`Archive plan ${editingPlan.name}`}
              />
              <Text style={styles.memberMeta}>
                Archiving stops future billing. Cycles and history are kept, and
                you can reactivate any time.
              </Text>
            </>
          ) : (
            <>
              <AppButton
                variant="secondary"
                label="Reactivate plan"
                onPress={confirmReactivate}
                disabled={loading}
                accessibilityLabel={`Reactivate plan ${editingPlan.name}`}
              />
              <Text style={styles.memberMeta}>
                This plan is archived. Reactivate it to bill members again.
              </Text>
            </>
          )}
        </>
      ) : null}
    </BottomSheet>
  );
}

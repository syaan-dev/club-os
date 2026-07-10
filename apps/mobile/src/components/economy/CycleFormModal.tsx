import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";
import { styles } from "../../styles";
import { useDues } from "../../context/domainHooks";
import { useUi } from "../../context/domainHooks";
import type { DuesCycle } from "../../types";
import { AppButton } from "../AppButton";
import { BottomSheet } from "../BottomSheet";
import { DateField } from "../DateField";
import { FormField } from "../FormField";
import { SelectField } from "../SelectField";

// Create / edit a billing cycle (leadership only). Owns its own form state and
// commits through the dues domain hook; the parent only toggles visibility.
export function CycleFormModal({
  visible,
  editingCycle,
  onClose,
}: {
  visible: boolean;
  editingCycle: DuesCycle | null;
  onClose: () => void;
}) {
  const {
    duesPlans,
    createDuesCycle,
    updateDuesCycle,
    generateDues,
    sendDuePaymentRequests,
  } = useDues();
  const { loading } = useUi();

  const [cyclePlanId, setCyclePlanId] = useState("");
  const [cycleLabel, setCycleLabel] = useState("");
  const [cycleDueDate, setCycleDueDate] = useState("");

  // Only active plans can be chosen for a new/edited cycle, but keep the
  // currently-selected plan visible even if it was archived after this cycle
  // was created, so editing doesn't silently drop it.
  const selectablePlans = duesPlans.filter(
    (plan) => plan.isActive || plan.id === cyclePlanId,
  );

  // Re-seed the form whenever the sheet opens, from the cycle being edited.
  useEffect(() => {
    if (!visible) {
      return;
    }
    if (editingCycle) {
      setCyclePlanId(editingCycle.duesPlanId);
      setCycleLabel(editingCycle.cycleLabel);
      setCycleDueDate(editingCycle.dueDate);
    } else {
      setCyclePlanId(duesPlans.find((plan) => plan.isActive)?.id ?? "");
      setCycleLabel("");
      setCycleDueDate("");
    }
  }, [visible, editingCycle, duesPlans]);

  const onSubmit = async () => {
    const payload = {
      duesPlanId: cyclePlanId,
      cycleLabel,
      dueDate: cycleDueDate,
    };
    if (editingCycle) {
      await updateDuesCycle(editingCycle.id, payload);
    } else {
      await createDuesCycle(payload);
    }
    onClose();
  };

  // Generating dues bills every active member and notifies them, so confirm
  // before firing this fan-out action.
  const confirmGenerate = () => {
    if (!editingCycle) {
      return;
    }
    Alert.alert(
      "Generate dues",
      `Bill every active member for ${editingCycle.planName} \u00b7 ${editingCycle.cycleLabel}? This creates dues and notifies members.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Generate",
          onPress: () => {
            void generateDues(editingCycle.id);
            onClose();
          },
        },
      ],
    );
  };

  // Resending payment requests messages every billed member, so confirm first.
  const confirmResend = () => {
    if (!editingCycle) {
      return;
    }
    Alert.alert(
      "Resend payment requests",
      `Send fresh payment requests to members billed in ${editingCycle.planName} \u00b7 ${editingCycle.cycleLabel}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send requests",
          onPress: () => {
            void sendDuePaymentRequests({ cycleId: editingCycle.id });
            onClose();
          },
        },
      ],
    );
  };

  return (
    <BottomSheet
      visible={visible}
      title={editingCycle ? "Edit billing cycle" : "New billing cycle"}
      onClose={onClose}
      scroll
    >
      <Text style={styles.fieldLabel}>Plan</Text>
      {selectablePlans.length === 0 ? (
        <Text style={styles.memberMeta}>Create a dues plan first.</Text>
      ) : (
        <SelectField
          value={cyclePlanId || null}
          options={selectablePlans.map((plan) => ({
            value: plan.id,
            label: plan.name,
          }))}
          onChange={setCyclePlanId}
          placeholder="Select a plan"
          accessibilityLabel="Select plan"
        />
      )}

      <FormField
        label="Cycle label"
        placeholder="2026-06"
        value={cycleLabel}
        onChangeText={setCycleLabel}
        accessibilityLabel="Cycle label"
      />

      <Text style={styles.fieldLabel}>Due date</Text>
      <DateField
        value={cycleDueDate}
        onChange={setCycleDueDate}
        placeholder="Pick a due date"
        accessibilityLabel="Due date"
      />

      <AppButton
        label={
          loading
            ? "Saving..."
            : editingCycle
              ? "Save cycle"
              : "Create billing cycle"
        }
        onPress={onSubmit}
        disabled={loading}
      />

      {editingCycle ? (
        <>
          <View style={styles.separator} />
          <Text style={styles.fieldLabel}>Actions</Text>
          <AppButton
            variant="secondary"
            label="Generate dues"
            onPress={confirmGenerate}
            disabled={loading}
            accessibilityLabel={`Generate dues for ${editingCycle.cycleLabel}`}
          />
          <AppButton
            variant="secondary"
            label="Resend payment requests"
            onPress={confirmResend}
            disabled={loading}
            accessibilityLabel={`Resend payment requests for ${editingCycle.cycleLabel}`}
          />
        </>
      ) : null}
    </BottomSheet>
  );
}

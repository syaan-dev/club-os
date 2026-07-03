import { useEffect, useState } from "react";
import { useDues } from "../../context/domainHooks";
import { useUi } from "../../context/domainHooks";
import type { TransactionType } from "../../types";
import { AppButton } from "../AppButton";
import { BottomSheet } from "../BottomSheet";
import { FormField } from "../FormField";
import { SegmentedControl } from "../SegmentedControl";

// Record a manual ledger transaction (leadership only). Owns its own form
// state and commits through the dues domain hook.
export function LedgerFormModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { recordTransaction } = useDues();
  const { loading } = useUi();

  const [txType, setTxType] = useState<TransactionType>("income");
  const [txAmount, setTxAmount] = useState("");
  const [txCategory, setTxCategory] = useState("");
  const [txMethod, setTxMethod] = useState("UPI");
  const [txDescription, setTxDescription] = useState("");

  // Reset the form each time the sheet opens.
  useEffect(() => {
    if (!visible) {
      return;
    }
    setTxType("income");
    setTxAmount("");
    setTxCategory("");
    setTxMethod("UPI");
    setTxDescription("");
  }, [visible]);

  const onSubmit = async () => {
    await recordTransaction({
      type: txType,
      amount: Number(txAmount),
      category: txCategory,
      paymentMethod: txMethod,
      description: txDescription,
    });
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      title="New transaction"
      onClose={onClose}
      scroll
    >
      <SegmentedControl
        value={txType}
        onChange={setTxType}
        accessibilityLabelFor={(option) => `Transaction type ${option.value}`}
        options={[
          { value: "income" as TransactionType, label: "Income" },
          { value: "expense" as TransactionType, label: "Expense" },
        ]}
      />

      <FormField
        label="Amount (INR)"
        placeholder="500"
        keyboardType="numeric"
        value={txAmount}
        onChangeText={setTxAmount}
        accessibilityLabel="Transaction amount"
      />

      <FormField
        label="Category"
        placeholder="Venue, Equipment, Sponsorship..."
        value={txCategory}
        onChangeText={setTxCategory}
        accessibilityLabel="Transaction category"
      />

      <FormField
        label="Payment method"
        placeholder="UPI"
        value={txMethod}
        onChangeText={setTxMethod}
        accessibilityLabel="Payment method"
      />

      <FormField
        label="Description (optional)"
        placeholder="Hall rent for June meet"
        value={txDescription}
        onChangeText={setTxDescription}
        accessibilityLabel="Transaction description"
      />

      <AppButton
        label={loading ? "Saving..." : "Record transaction"}
        onPress={onSubmit}
        disabled={loading}
      />
    </BottomSheet>
  );
}

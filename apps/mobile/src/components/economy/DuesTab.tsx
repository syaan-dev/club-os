import { useMemo } from "react";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { styles, colors } from "../../styles";
import { useDues, useMembers, useUi } from "../../context/domainHooks";
import type { MemberDue } from "../../types";
import { AppButton } from "../AppButton";
import { BottomSheet } from "../BottomSheet";
import { dueStatusLabel, dueStatusStyle, formatAmount } from "./format";
type DueSection = {
  key: string;
  planName: string;
  cycleLabel: string;
  dueDate: string;
  billed: number;
  collected: number;
  data: MemberDue[];
};

// Groups member dues by billing cycle (plan + cycle label) so each plan's
// collection reads as a self-contained block with its own subtotal. Cycles are
// ordered most-recent-due first, then by plan name.
function groupDuesByCycle(dues: MemberDue[]): DueSection[] {
  const byCycle = new Map<string, DueSection>();

  for (const due of dues) {
    const key = `${due.planName}\u0000${due.cycleLabel}\u0000${due.dueDate}`;
    let section = byCycle.get(key);
    if (!section) {
      section = {
        key,
        planName: due.planName,
        cycleLabel: due.cycleLabel,
        dueDate: due.dueDate,
        billed: 0,
        collected: 0,
        data: [],
      };
      byCycle.set(key, section);
    }
    section.billed += due.amountDue;
    section.collected += due.amountPaid;
    section.data.push(due);
  }

  return Array.from(byCycle.values()).sort((a, b) => {
    if (a.dueDate !== b.dueDate) {
      return a.dueDate < b.dueDate ? 1 : -1;
    }
    return a.planName.localeCompare(b.planName);
  });
}

// "Dues" tab: collection metrics plus the per-cycle dues list. Each actionable
// row exposes a trailing chevron that opens an action sheet (Pay now, Mark
// paid, Resend request) instead of crowding the row with inline buttons.
export function DuesTab() {
  const {
    memberDues,
    duesSummary,
    duesLoading,
    initiateDuePayment,
    markDuePaid,
    sendDuePaymentRequests,
  } = useDues();
  const { members, currentMemberId, currentRole } = useMembers();
  const { loading } = useUi();

  const sections = useMemo(() => groupDuesByCycle(memberDues), [memberDues]);
  const [markingDueId, setMarkingDueId] = useState<string | null>(null);
  const [actionDueId, setActionDueId] = useState<string | null>(null);

  const metrics: { label: string; value: string | number }[] = [
    { label: "Total members", value: members.length },
    { label: "Total billed", value: formatAmount(duesSummary.totalBilled) },
    { label: "Collected", value: formatAmount(duesSummary.totalCollected) },
    { label: "Outstanding", value: formatAmount(duesSummary.totalOutstanding) },
    { label: "Collection health", value: `${duesSummary.collectionPercent}%` },
    { label: "Overdue dues", value: duesSummary.overdueCount },
  ];

  const canMarkPaid = currentRole === "Owner" || currentRole === "Treasurer";
  const selectedDue = memberDues.find((due) => due.id === markingDueId) ?? null;
  const actionDue = memberDues.find((due) => due.id === actionDueId) ?? null;

  // Which actions apply to a due drives both the trailing chevron (only shown
  // when at least one action exists) and the contents of the action sheet.
  const dueActions = (due: MemberDue) => {
    const outstanding = due.status === "pending" || due.status === "overdue";
    return {
      canPay: outstanding && due.memberId === currentMemberId,
      canMark: outstanding && canMarkPaid,
      canResend: outstanding && canMarkPaid,
    };
  };

  const hasActions = (due: MemberDue) => {
    const actions = dueActions(due);
    return actions.canPay || actions.canMark || actions.canResend;
  };

  const onPickMethod = async (method: "Cash" | "UPI" | "Bank") => {
    if (!selectedDue) {
      return;
    }
    await markDuePaid(selectedDue, method);
    setMarkingDueId(null);
  };

  return (
    <>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Dues dashboard</Text>
        <View style={styles.metricGrid}>
          {metrics.map((metric) => (
            <View key={metric.label} style={styles.metricCard}>
              <Text style={styles.metricLabel}>{metric.label}</Text>
              <Text style={styles.metricValue}>{metric.value}</Text>
            </View>
          ))}
        </View>
      </View>

      <Text style={styles.subTitle}>Member dues</Text>
      {duesLoading && memberDues.length === 0 ? (
        <ActivityIndicator color={colors.accent} />
      ) : memberDues.length === 0 ? (
        <Text style={styles.memberMeta}>
          No dues assigned yet. Create a plan and cycle under Plans to start
          tracking collections.
        </Text>
      ) : null}

      {sections.map((section) => (
        <View key={section.key} style={styles.card}>
          <View style={styles.duesGroupHeader}>
            <View style={styles.dueRowText}>
              <Text style={styles.duesGroupTitle}>{section.planName}</Text>
              <Text style={styles.memberMeta}>
                {section.cycleLabel}
                {section.dueDate ? ` \u00b7 Due ${section.dueDate}` : ""}
              </Text>
            </View>
            <Text style={styles.duesGroupSubtotal}>
              {formatAmount(section.collected)} of{" "}
              {formatAmount(section.billed)}
            </Text>
          </View>

          {section.data.map((item, index) => {
            const actionable = hasActions(item);
            const row = (
              <View style={styles.memberRow}>
                <View style={styles.dueRowText}>
                  <Text style={styles.memberName}>{item.memberName}</Text>
                  <Text style={styles.metaText}>
                    Paid {formatAmount(item.amountPaid)} of{" "}
                    {formatAmount(item.amountDue)}
                  </Text>
                </View>
                <View style={styles.dueRowStatus}>
                  <Text style={dueStatusStyle(item.status)}>
                    {dueStatusLabel(item.status)}
                  </Text>
                  {actionable ? (
                    <Text style={styles.headerChevron}>{"\u203A"}</Text>
                  ) : null}
                </View>
              </View>
            );
            return (
              <View key={item.id}>
                {index > 0 ? <View style={styles.separator} /> : null}
                {actionable ? (
                  <Pressable
                    onPress={() => setActionDueId(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Actions for ${item.memberName}`}
                  >
                    {row}
                  </Pressable>
                ) : (
                  row
                )}
              </View>
            );
          })}
        </View>
      ))}

      <BottomSheet
        visible={Boolean(actionDue)}
        title="Due actions"
        onClose={() => setActionDueId(null)}
      >
        {actionDue ? (
          <>
            <Text style={styles.memberMeta}>
              {actionDue.memberName} · {actionDue.cycleLabel} · Remaining{" "}
              {formatAmount(
                Math.max(actionDue.amountDue - actionDue.amountPaid, 0),
              )}
            </Text>
            <View style={{ gap: 10 }}>
              {dueActions(actionDue).canPay ? (
                <AppButton
                  variant="secondary"
                  label="Pay now"
                  onPress={() => {
                    const due = actionDue;
                    setActionDueId(null);
                    void initiateDuePayment(due);
                  }}
                  disabled={loading}
                  accessibilityLabel={`Pay dues for ${actionDue.cycleLabel}`}
                />
              ) : null}
              {dueActions(actionDue).canMark ? (
                <AppButton
                  variant="secondary"
                  label="Mark as paid"
                  onPress={() => {
                    setMarkingDueId(actionDue.id);
                    setActionDueId(null);
                  }}
                  disabled={loading}
                  accessibilityLabel={`Mark dues paid for ${actionDue.memberName}`}
                />
              ) : null}
              {dueActions(actionDue).canResend ? (
                <AppButton
                  variant="secondary"
                  label="Resend payment request"
                  onPress={() => {
                    const due = actionDue;
                    setActionDueId(null);
                    void sendDuePaymentRequests({ dueId: due.id });
                  }}
                  disabled={loading}
                  accessibilityLabel={`Resend payment request to ${actionDue.memberName}`}
                />
              ) : null}
            </View>
          </>
        ) : null}
      </BottomSheet>

      <BottomSheet
        visible={Boolean(selectedDue)}
        title="Mark as paid"
        onClose={() => setMarkingDueId(null)}
      >
        {selectedDue ? (
          <Text style={styles.memberMeta}>
            {selectedDue.memberName} · {selectedDue.cycleLabel} · Remaining{" "}
            {formatAmount(
              Math.max(selectedDue.amountDue - selectedDue.amountPaid, 0),
            )}
          </Text>
        ) : null}
        <View style={{ gap: 10 }}>
          {(["Cash", "UPI", "Bank"] as const).map((method) => (
            <Pressable
              key={method}
              onPress={() => void onPickMethod(method)}
              disabled={loading}
              style={[styles.switchRow, loading && styles.buttonDisabled]}
              accessibilityRole="button"
              accessibilityLabel={`Mark paid via ${method}`}
            >
              <Text style={styles.memberName}>{method}</Text>
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </>
  );
}

import { useEffect, useState } from "react";
import { useActivities, useUi } from "../../context/domainHooks";
import { AppButton } from "../AppButton";
import { BottomSheet } from "../BottomSheet";
import { FormField } from "../FormField";

// Post a notice / announcement (leadership only). Owns its own form state and
// commits through the activities domain hook.
export function AnnouncementFormModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { createAnnouncement } = useActivities();
  const { loading } = useUi();

  const [announceTitle, setAnnounceTitle] = useState("");
  const [announceBody, setAnnounceBody] = useState("");

  // Reset the form each time the sheet opens.
  useEffect(() => {
    if (!visible) {
      return;
    }
    setAnnounceTitle("");
    setAnnounceBody("");
  }, [visible]);

  const onSubmit = async () => {
    await createAnnouncement({ title: announceTitle, body: announceBody });
    onClose();
  };

  return (
    <BottomSheet visible={visible} title="New notice" onClose={onClose} scroll>
      <FormField
        label="Title"
        placeholder="Venue changed for Saturday"
        value={announceTitle}
        onChangeText={setAnnounceTitle}
        accessibilityLabel="Announcement title"
      />

      <FormField
        label="Message"
        style={{ minHeight: 80 }}
        placeholder="Share the details..."
        value={announceBody}
        onChangeText={setAnnounceBody}
        multiline
        accessibilityLabel="Announcement message"
      />

      <AppButton
        label={loading ? "Posting..." : "Post notice"}
        onPress={onSubmit}
        disabled={loading || announceTitle.trim().length === 0}
      />
    </BottomSheet>
  );
}

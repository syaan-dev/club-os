import { ScrollView, Text, View } from "react-native";
import { styles } from "../../styles";
import type { Announcement } from "../../types";
import { BottomSheet } from "../BottomSheet";
import { formatDateTime } from "./format";

// Email-style reader for a single notice. The parent owns marking-as-read so
// this stays a pure presentation sheet driven by the `notice` prop.
export function NoticeDetailModal({
  notice,
  onClose,
}: {
  notice: Announcement | null;
  onClose: () => void;
}) {
  return (
    <BottomSheet visible={notice !== null} onClose={onClose}>
      {notice ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          <Text style={styles.noticeDetailSubject}>{notice.title}</Text>
          <Text style={styles.noticeDetailMeta}>
            {notice.createdByName} {"\u00b7"} {formatDateTime(notice.createdAt)}
          </Text>
          <View style={styles.separator} />
          <Text style={styles.noticeDetailBody}>{notice.body}</Text>
        </ScrollView>
      ) : null}
    </BottomSheet>
  );
}

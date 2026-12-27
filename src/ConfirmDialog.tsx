import { Modal, Pressable, Text, View } from "react-native";
import { Button, s } from "./ui";

/** Centered confirmation dialog for destructive actions. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <Pressable
        accessibilityLabel="Close confirmation"
        onPress={onCancel}
        style={{
          flex: 1,
          backgroundColor: "#19163266",
          justifyContent: "center",
          padding: 20,
        }}
      >
        <Pressable
          onPress={() => {}}
          style={{
            backgroundColor: "white",
            borderRadius: 24,
            padding: 20,
            gap: 12,
          }}
        >
          <View style={{ gap: 6 }}>
            <Text style={[s.bold, { fontSize: 19 }]}>{title}</Text>
            <Text style={s.sub}>{message}</Text>
          </View>
          <Button title={confirmLabel} danger={destructive} onPress={onConfirm} />
          <Button light title={cancelLabel} onPress={onCancel} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

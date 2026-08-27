import DateTimePicker from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';

type NativeDatePickerProps = {
  value: Date;
  onPick(date: Date): void;
  onDismiss(): void;
};

export function NativeDatePicker({ value, onPick, onDismiss }: NativeDatePickerProps) {
  return (
    <DateTimePicker
      mode="date"
      display={Platform.OS === 'ios' ? 'inline' : 'default'}
      value={value}
      onChange={(event, selectedDate) => {
        if (event.type === 'dismissed' || !selectedDate) {
          onDismiss();
          return;
        }

        onPick(selectedDate);
      }}
    />
  );
}

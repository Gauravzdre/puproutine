declare module '@react-native-community/datetimepicker' {
  import type { ComponentType } from 'react';

  export type DateTimePickerProps = {
    value: Date;
    mode?: 'date' | 'time' | 'datetime' | 'countdown';
    display?: 'default' | 'spinner' | 'calendar' | 'clock' | 'compact' | 'inline';
    onChange?: (event: { type?: string }, date?: Date) => void;
  };

  const DateTimePicker: ComponentType<DateTimePickerProps>;
  export default DateTimePicker;
}

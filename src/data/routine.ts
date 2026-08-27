import type { ComponentProps } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export type RoutineAction = {
  id: string;
  label: string;
  icon: IconName;
  state: 'locked' | 'ready';
  helper?: string;
  tone: 'primary' | 'blue' | 'orange' | 'red';
};

export type RoutineEvent = {
  id: string;
  time: string;
  title: string;
  icon: IconName;
  tone: RoutineAction['tone'];
  category?: 'Meals' | 'Walks' | 'Potty' | 'Medicine' | 'Care';
  actor?: string;
  dateKey?: string;
  detail?: string;
  loggedAt?: number;
};

export type RoutineTone = RoutineAction['tone'];

export type MedicalRecordType = 'vaccination' | 'vet-visit' | 'medication' | 'note';

export type MedicalRecord = {
  id: string;
  type: MedicalRecordType;
  title: string;
  date: string;
  provider: string;
  notes: string;
  nextDue?: string;
  icon: IconName;
  tone: RoutineTone;
};

export const summaryItems: Array<{
  id: string;
  label: string;
  icon: IconName;
  tone: RoutineTone;
}> = [
  { id: 'meals', label: '3 meals', icon: 'silverware-fork-knife', tone: 'primary' as const },
  { id: 'walks', label: '2 walks', icon: 'walk', tone: 'blue' as const },
  { id: 'potty', label: '4 potty', icon: 'water', tone: 'orange' as const },
];

export const quickActions: RoutineAction[] = [
  {
    id: 'fed',
    label: 'Fed',
    icon: 'silverware-fork-knife',
    state: 'ready',
    tone: 'primary',
  },
  { id: 'walked', label: 'Walked', icon: 'walk', state: 'ready', tone: 'blue' },
  { id: 'potty', label: 'Potty', icon: 'water', state: 'ready', tone: 'orange' },
  { id: 'played', label: 'Played', icon: 'tennis-ball', state: 'ready', tone: 'primary' },
  { id: 'groomed', label: 'Groomed', icon: 'content-cut', state: 'ready', tone: 'blue' },
  { id: 'medicine', label: 'Medicine', icon: 'pill', state: 'ready', tone: 'red' },
];

export const timelineEvents: RoutineEvent[] = [
];

export const navItems: Array<{
  id: string;
  label: string;
  icon: IconName;
  active: boolean;
}> = [
  { id: 'routine', label: 'Routine', icon: 'calendar-sync', active: true },
  { id: 'timeline', label: 'Timeline', icon: 'timeline-clock-outline', active: false },
  { id: 'medical', label: 'Medical', icon: 'medical-bag', active: false },
  { id: 'stats', label: 'Stats', icon: 'chart-bar', active: false },
  { id: 'settings', label: 'Settings', icon: 'cog-outline', active: false },
];

export const timelineFilters = ['All', 'Meals', 'Walks', 'Potty', 'Medicine'];

export const medicalRecordTypes: Array<{
  id: MedicalRecordType;
  label: string;
  icon: IconName;
  tone: RoutineTone;
}> = [
  { id: 'vaccination', label: 'Vaccine', icon: 'needle', tone: 'primary' },
  { id: 'vet-visit', label: 'Vet Visit', icon: 'stethoscope', tone: 'blue' },
  { id: 'medication', label: 'Medicine', icon: 'pill', tone: 'red' },
  { id: 'note', label: 'Note', icon: 'clipboard-text-outline', tone: 'orange' },
];

export const medicalRecords: MedicalRecord[] = [
];

export const detailedEvents: Array<
  RoutineEvent & {
    actor: string;
    detail: string;
  }
> = [
  {
    id: 'medicine-detail',
    time: '7:00 PM',
    title: 'Medicine given',
    detail: 'Heartworm chewable',
    actor: 'Gaurav',
    icon: 'pill',
    tone: 'red',
  },
  {
    id: 'dinner-detail',
    time: '6:45 PM',
    title: 'Dinner fed',
    detail: '1 cup kibble + topper',
    actor: 'Mom',
    icon: 'silverware-fork-knife',
    tone: 'primary',
  },
  {
    id: 'walk-detail',
    time: '5:35 PM',
    title: 'Evening walk',
    detail: '18 minutes around the block',
    actor: 'Dad',
    icon: 'walk',
    tone: 'blue',
  },
  {
    id: 'potty-detail',
    time: '4:20 PM',
    title: 'Bruno peed',
    detail: 'Backyard break',
    actor: 'Mom',
    icon: 'water',
    tone: 'orange',
  },
  {
    id: 'breakfast-detail',
    time: '8:10 AM',
    title: 'Breakfast fed',
    detail: 'Gaurav fed Bruno',
    actor: 'Gaurav',
    icon: 'silverware-fork-knife',
    tone: 'primary',
  },
];

export const weeklyStats = [
] satisfies Array<{
  id: string;
  label: string;
  value: string;
  icon: IconName;
  tone: RoutineTone;
  progress: number;
}>;

export const trendDays = [
  { day: 'Mon', value: 0 },
  { day: 'Tue', value: 0 },
  { day: 'Wed', value: 0 },
  { day: 'Thu', value: 0 },
  { day: 'Fri', value: 0 },
  { day: 'Sat', value: 0 },
  { day: 'Sun', value: 0 },
];

export const settingGroups = [
  {
    title: 'Household & Pets',
    rows: [
      { id: 'members', label: 'Household Members', value: 'Manage', icon: 'account-group-outline', kind: 'chevron' },
      { id: 'dogs', label: 'Dogs', value: 'Manage', icon: 'dog', kind: 'chevron' },
      { id: 'medical', label: 'Medical Records', value: 'Open', icon: 'medical-bag', kind: 'chevron' },
    ],
  },
  {
    title: 'Preferences',
    rows: [
      { id: 'reminders', label: 'Reminders', value: 'Toggle', icon: 'bell-outline', kind: 'toggle-on' },
      { id: 'notifications', label: 'Notifications', value: 'Manage', icon: 'cellphone-message', kind: 'chevron' },
      { id: 'sync', label: 'Cloud Sync', value: 'Account', icon: 'cloud-sync-outline', kind: 'toggle-off' },
    ],
  },
  {
    title: 'Account & Data',
    rows: [
      { id: 'subscription', label: 'Subscription', value: 'Manage', icon: 'credit-card-outline', kind: 'chevron' },
      { id: 'export', label: 'Data Export', value: 'JSON', icon: 'download-outline', kind: 'chevron' },
    ],
  },
] satisfies Array<{
  title: string;
  rows: Array<{
    id: string;
    label: string;
    value: string;
    icon: IconName;
    kind: 'chevron' | 'toggle-on' | 'toggle-off';
  }>;
}>;

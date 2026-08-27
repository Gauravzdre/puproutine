import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  medicalRecordTypes,
  navItems,
  quickActions,
  settingGroups,
  summaryItems,
  timelineFilters,
  type MedicalRecord,
  type MedicalRecordType,
  type RoutineAction,
  type RoutineEvent,
} from '@/data/routine';
import { stitchRadius, stitchSpacing, stitchThemes, type PupTheme, type PupThemeName } from '@/design/stitch';
import { mergeRoutineEvents, syncRoutineEvent, unsyncedLocalEvents } from '@/firebase/event-sync';
import { useCloudEvents } from '@/hooks/use-cloud-events';
import { useFirebaseSession } from '@/hooks/use-firebase-session';
import { useRoutinePersistence } from '@/hooks/use-routine-persistence';
import {
  buySubscriptionPackage,
  loadSubscriptionState,
  restoreSubscription,
  type SubscriptionState,
} from '@/purchases/revenuecat';
import { NativeDatePicker } from './native-date-picker';

const avatarUrl =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuB-tywtFiE30Tq7hLIsTDTfiJ1FdNSNoevZ4p0hWRWw5FI2OLJJ9JGsGD9lYFC2wpRmzy8NgwHglv20Df-ofXDdyRK-vW3eYUo4Ld6Vc2Sj4vPu7Zhz5FZyQNfsrpXRDbGFW_ckHZU4SfgO5igJOp45shFYwelCt9AZ3F3ooCN_TLD8HAfTgmnSP9ibwkCXJMEUvGZl1hG1T8FdX5a8n6a2qdG0BlVT2GDOCEW87J_-xu4OAW_sOJQ6A8v528I5Zlj1WvcLUk_2SMnm';

export default function PupDashboard() {
  const systemScheme = useColorScheme();
  const { ready, snapshot, setSnapshot } = useRoutinePersistence();
  const cloud = useFirebaseSession();
  const cloudTimeline = useCloudEvents(cloud.householdId, cloud.dogId);
  const uploadedLocalIds = useRef(new Set<string>());
  const [accountForm, setAccountForm] = useState({
    displayName: '',
    email: '',
    password: '',
  });
  const [medicalForm, setMedicalForm] = useState({
    type: 'vaccination' as MedicalRecordType,
    title: '',
    date: '',
    provider: '',
    notes: '',
    nextDue: '',
  });
  const [datePickerTarget, setDatePickerTarget] = useState<'date' | 'nextDue' | null>(null);
  const [timelineDateOpen, setTimelineDateOpen] = useState(false);
  const [deleteArmed, setDeleteArmed] = useState(false);
  const [subscription, setSubscription] = useState<SubscriptionState>({
    configured: false,
    premium: false,
    packages: [],
    message: 'Checking subscription...',
  });
  const [subscriptionBusy, setSubscriptionBusy] = useState(false);
  const selectedTheme = snapshot.selectedTheme || (systemScheme === 'dark' ? 'dark' : 'light');
  const localEvents = snapshot.events;
  const events = mergeRoutineEvents({ cloudEvents: cloudTimeline.events, localEvents });
  const todayKey = dateKeyFromDate(new Date());
  const yesterdayKey = dateKeyFromDate(addDays(new Date(), -1));
  const activeTab = snapshot.activeTab;
  const activeFilter = snapshot.activeFilter;
  const activeTimelineDate = snapshot.activeTimelineDate || 'today';
  const counts = buildCounts(events);
  const notice = ready ? snapshot.notice : 'Loading saved routine...';
  const reminderDone = snapshot.reminderDone;
  const theme = stitchThemes[selectedTheme];
  const styles = useMemo(() => createStyles(theme), [theme]);
  const cloudUser = cloud.status === 'signed-in' ? cloud.user : null;
  const signedIn = cloudUser !== null;
  const authReady = accountForm.email.trim().length > 0 && accountForm.password.length >= 6 && !cloud.busy;
  const medicalRecords = snapshot.medicalRecords;
  const nextMedicalRecord = medicalRecords.find((record) => record.nextDue);
  const medicalReady = medicalForm.title.trim().length > 0 && medicalForm.date.trim().length > 0;
  const filteredEvents = events.filter((event) => {
    const filterMatches = activeFilter === 'All' || event.category === activeFilter;
    const eventDateKey = event.dateKey ?? todayKey;
    const dateMatches =
      activeTimelineDate === 'all' ||
      (activeTimelineDate === 'today' && eventDateKey === todayKey) ||
      (activeTimelineDate === 'yesterday' && eventDateKey === yesterdayKey) ||
      eventDateKey === activeTimelineDate;

    return filterMatches && dateMatches;
  });
  const timelineDateOptions = buildTimelineDateOptions(events, todayKey, yesterdayKey);
  const visibleMedicalRecords = medicalRecords.filter((record) => record.type === snapshot.activeMedicalType);
  const computedStats = buildStats(events);
  const trendDays = buildTrendDays(events);
  const selectedSettingsPanel = snapshot.activeSettingsPanel;

  useEffect(() => {
    if (!cloud.user || !cloud.householdId || !cloud.dogId || snapshot.events.length === 0) return;

    const missingEvents = unsyncedLocalEvents({
      cloudEvents: cloudTimeline.events,
      localEvents: snapshot.events,
    }).filter((event) => !uploadedLocalIds.current.has(event.id));

    for (const event of missingEvents) {
      uploadedLocalIds.current.add(event.id);
      void syncCloudEvent(event);
    }
  }, [cloud.dogId, cloud.householdId, cloud.user, cloudTimeline.events, snapshot.events]);

  useEffect(() => {
    let active = true;

    loadSubscriptionState(cloud.user?.uid)
      .then((state) => {
        if (active) setSubscription(state);
      })
      .catch((error) => {
        if (!active) return;
        setSubscription({
          configured: false,
          premium: false,
          packages: [],
          message: subscriptionErrorMessage(error),
        });
      });

    return () => {
      active = false;
    };
  }, [cloud.user?.uid]);

  function logAction(action: RoutineAction) {
    if (action.state === 'locked') {
      setSnapshot((current) => ({
        ...current,
        notice: 'Fed is locked for 30 minutes to prevent double-feeding.',
      }));
      return;
    }

    const nextEvent = eventFromAction(action);
    void syncCloudEvent(nextEvent);
    setSnapshot((current) => {
      return {
        ...current,
        events: [nextEvent, ...current.events],
        notice: `${nextEvent.title} logged just now.`,
        counts: {
          ...current.counts,
          meals: action.id === 'fed' ? current.counts.meals + 1 : current.counts.meals,
          walks: action.id === 'walked' ? current.counts.walks + 1 : current.counts.walks,
          potty: action.id === 'potty' ? current.counts.potty + 1 : current.counts.potty,
        },
      };
    });
  }

  function logDinner() {
    if (reminderDone) {
      setSnapshot((current) => ({
        ...current,
        notice: 'Dinner is already logged.',
      }));
      return;
    }

    const dinnerEvent: RoutineEvent = {
      id: `dinner-${Date.now()}`,
      time: 'Now',
      title: 'Dinner logged',
      icon: 'silverware-fork-knife',
      tone: 'primary',
    };

    void syncCloudEvent(dinnerEvent);
    setSnapshot((current) => {
      return {
        ...current,
        reminderDone: true,
        counts: { ...current.counts, meals: current.counts.meals + 1 },
        events: [withEventDefaults(dinnerEvent, 'Meals'), ...current.events],
        notice: 'Dinner logged. Everyone in the household can see it.',
      };
    });
  }

  function saveMedicalRecord() {
    if (!medicalReady) {
      setSnapshot((current) => ({
        ...current,
        notice: 'Add a record title and date first.',
      }));
      return;
    }

    const selectedType = medicalRecordTypes.find((type) => type.id === medicalForm.type) ?? medicalRecordTypes[0];
    const record: MedicalRecord = {
      id: `medical-${Date.now()}`,
      type: selectedType.id,
      title: medicalForm.title.trim(),
      date: medicalForm.date.trim(),
      provider: medicalForm.provider.trim() || 'Household record',
      notes: medicalForm.notes.trim() || 'No notes added.',
      nextDue: medicalForm.nextDue.trim() || undefined,
      icon: selectedType.icon,
      tone: selectedType.tone,
    };

    setSnapshot((current) => ({
      ...current,
      activeMedicalType: record.type,
      medicalRecords: [record, ...current.medicalRecords],
      notice: `${record.title} saved to Bruno's medical history.`,
    }));
    setMedicalForm({
      type: 'vaccination',
      title: '',
      date: '',
      provider: '',
      notes: '',
      nextDue: '',
    });
  }

  async function syncCloudEvent(event: RoutineEvent) {
    if (!cloud.user || !cloud.householdId || !cloud.dogId) return;

    try {
      await syncRoutineEvent({
        actorUid: cloud.user.uid,
        actorName: cloud.user.displayName || cloud.user.email || 'Household member',
        dogId: cloud.dogId,
        event,
        householdId: cloud.householdId,
      });
    } catch {
      setSnapshot((current) => ({
        ...current,
        notice: 'Saved locally. Cloud sync will retry after Firebase is reachable.',
      }));
    }
  }

  function handleDatePicked(selectedDate: Date) {
    const target = datePickerTarget;

    setDatePickerTarget(null);
    if (!target) return;

    setMedicalForm((current) => ({
      ...current,
      [target]: formatInputDate(selectedDate),
    }));
  }

  function handleSettingsRow(rowId: string, label: string) {
    if (rowId === 'medical') {
      setSnapshot((current) => ({
        ...current,
        activeTab: 'medical',
        notice: 'Medical records opened.',
      }));
      return;
    }

    if (rowId === 'sync') {
      setSnapshot((current) => ({
        ...current,
        activeSettingsPanel: 'sync',
        notice: signedIn ? 'Cloud sync is connected.' : 'Sign in to turn cloud sync on.',
      }));
      return;
    }

    if (rowId === 'reminders') {
      setSnapshot((current) => ({
        ...current,
        remindersEnabled: !current.remindersEnabled,
        notice: !current.remindersEnabled ? 'Reminders turned on.' : 'Reminders turned off.',
      }));
      return;
    }

    if (rowId === 'notifications') {
      setSnapshot((current) => ({
        ...current,
        notificationsEnabled: !current.notificationsEnabled,
        activeSettingsPanel: 'notifications',
        notice: !current.notificationsEnabled ? 'In-app notification preference turned on.' : 'Notifications turned off.',
      }));
      return;
    }

    if (rowId === 'export') {
      setSnapshot((current) => ({
        ...current,
        activeSettingsPanel: 'export',
        notice: `Export prepared with ${current.events.length} timeline events and ${current.medicalRecords.length} medical records.`,
      }));
      return;
    }

    if (rowId === 'subscription') {
      void refreshSubscriptionPanel();
    }

    setSnapshot((current) => ({
      ...current,
      activeSettingsPanel: rowId,
      notice: `${label} opened.`,
    }));
  }

  async function refreshSubscriptionPanel() {
    setSubscriptionBusy(true);
    try {
      const state = await loadSubscriptionState(cloud.user?.uid);
      setSubscription(state);
      setSnapshot((current) => ({ ...current, notice: state.message }));
    } catch (error) {
      const message = subscriptionErrorMessage(error);
      setSubscription((current) => ({ ...current, message }));
      setSnapshot((current) => ({ ...current, notice: message }));
    } finally {
      setSubscriptionBusy(false);
    }
  }

  async function purchasePremium(packageId: string) {
    const selectedPackage = subscription.packages.find((item) => item.id === packageId);
    if (!selectedPackage) return;

    setSubscriptionBusy(true);
    try {
      const premium = await buySubscriptionPackage(selectedPackage);
      const state = await loadSubscriptionState(cloud.user?.uid);
      setSubscription({ ...state, premium });
      setSnapshot((current) => ({
        ...current,
        notice: premium ? 'Premium is active.' : 'Purchase finished, but premium is not active yet.',
      }));
    } catch (error) {
      const message = subscriptionErrorMessage(error);
      setSnapshot((current) => ({ ...current, notice: message }));
    } finally {
      setSubscriptionBusy(false);
    }
  }

  async function restorePremium() {
    setSubscriptionBusy(true);
    try {
      const premium = await restoreSubscription();
      const state = await loadSubscriptionState(cloud.user?.uid);
      setSubscription({ ...state, premium });
      setSnapshot((current) => ({
        ...current,
        notice: premium ? 'Premium purchase restored.' : 'No active premium purchase found.',
      }));
    } catch (error) {
      setSnapshot((current) => ({ ...current, notice: subscriptionErrorMessage(error) }));
    } finally {
      setSubscriptionBusy(false);
    }
  }

  return (
    <View style={styles.app}>
      <StatusBar style={selectedTheme === 'dark' ? 'light' : 'dark'} />
      <SafeAreaView edges={['top']} style={styles.headerSafeArea}>
        <View style={styles.header}>
          <View style={styles.dogIdentity}>
            <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
            <View>
              <Text style={styles.brand}>{selectedTheme === 'light' ? 'PupRoutine' : 'Bruno'}</Text>
              <Text style={styles.subtitle}>
                {selectedTheme === 'light' ? 'Bruno - All good!' : 'All good!'}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: selectedTheme === 'dark' }}
            accessibilityLabel="Toggle dark mode"
            onPress={() =>
              setSnapshot((current) => ({
                ...current,
                selectedTheme: selectedTheme === 'dark' ? 'light' : 'dark',
              }))
            }
            style={({ pressed }) => [styles.themeButton, pressed && styles.pressed]}>
            <MaterialCommunityIcons
              name={selectedTheme === 'dark' ? 'weather-sunny' : 'weather-night'}
              size={24}
              color={theme.primary}
            />
          </Pressable>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'routine' && (
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.sectionEyebrow}>Last 24 Hours</Text>
              <View style={styles.summaryRow}>
                {summaryItems.map((item) => (
                  <View key={item.id} style={[styles.summaryChip, chipStyle(theme, item.tone)]}>
                    <MaterialCommunityIcons name={item.icon} size={16} color={toneColor(theme, item.tone)} />
                    <Text style={[styles.summaryText, { color: toneColor(theme, item.tone) }]}>
                      {summaryLabel(item.id, counts)}
                    </Text>
                  </View>
                ))}
              </View>
              <Text style={styles.noticeText}>{notice}</Text>
            </View>

            <View>
              <Text style={selectedTheme === 'dark' ? styles.sectionEyebrow : styles.sectionTitle}>
                Quick Actions
              </Text>
              <View style={styles.actionGrid}>
                {quickActions.map((action) => {
                  const locked = action.state === 'locked';
                  return (
                    <Pressable
                      key={action.id}
                      accessibilityRole="button"
                      accessibilityLabel={locked ? `${action.label}. ${action.helper}` : `Log ${action.label}`}
                      onPress={() => logAction(action)}
                      style={({ pressed }) => [
                        styles.actionButton,
                        locked ? styles.actionButtonLocked : styles.actionButtonReady,
                        pressed && styles.pressed,
                      ]}>
                      {locked && (
                        <MaterialCommunityIcons
                          name="lock-outline"
                          size={16}
                          color={theme.disabledText}
                          style={styles.lockIcon}
                        />
                      )}
                      <MaterialCommunityIcons
                        name={action.icon}
                        size={34}
                        color={locked ? theme.disabledText : toneColor(theme, action.tone)}
                      />
                      <Text style={[styles.actionLabel, locked && styles.disabledText]}>{action.label}</Text>
                      {action.helper && <Text style={styles.actionHelper}>{action.helper}</Text>}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.timelineSection}>
              <View style={styles.timelineTitleRow}>
                <Text style={selectedTheme === 'dark' ? styles.sectionEyebrow : styles.sectionTitle}>
                  Today's Timeline
                </Text>
                {selectedTheme === 'light' && <Text style={styles.viewAll}>View All</Text>}
              </View>
              <View style={styles.timelineList}>
                {events.length === 0 ? (
                  <Text style={styles.emptyText}>No routine events logged yet.</Text>
                ) : events.slice(0, 5).map((event) => (
                  <View key={event.id} style={styles.timelineItem}>
                    <View style={[styles.timelineDot, { borderColor: toneColor(theme, event.tone) }]}>
                      <MaterialCommunityIcons
                        name={event.icon}
                        size={12}
                        color={toneColor(theme, event.tone)}
                      />
                    </View>
                    <View style={styles.timelineCopy}>
                      <Text style={styles.eventTitle}>{event.title}</Text>
                      <Text style={styles.eventTime}>{event.time}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}

        {activeTab === 'timeline' && (
          <>
            <View style={styles.pageHeader}>
              <Text style={styles.pageTitle}>Today's Timeline</Text>
              <Text style={styles.pageSubtitle}>{timelineSubtitle(activeTimelineDate, todayKey, yesterdayKey)}</Text>
            </View>
            <View style={styles.dropdownWrap}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: timelineDateOpen }}
                onPress={() => setTimelineDateOpen((current) => !current)}
                style={({ pressed }) => [styles.dropdownButton, pressed && styles.pressed]}>
                <MaterialCommunityIcons name="calendar-month-outline" size={18} color={theme.primary} />
                <Text style={styles.dropdownText}>
                  {timelineDateOptions.find((option) => option.id === activeTimelineDate)?.label ?? 'All dates'}
                </Text>
                <MaterialCommunityIcons name={timelineDateOpen ? 'chevron-up' : 'chevron-down'} size={20} color={theme.textMuted} />
              </Pressable>
              {timelineDateOpen && (
                <View style={styles.dropdownMenu}>
                  {timelineDateOptions.map((option) => (
                    <Pressable
                      key={option.id}
                      onPress={() => {
                        setSnapshot((current) => ({ ...current, activeTimelineDate: option.id }));
                        setTimelineDateOpen(false);
                      }}
                      style={({ pressed }) => [styles.dropdownOption, pressed && styles.pressed]}>
                      <Text style={[styles.dropdownOptionText, activeTimelineDate === option.id && styles.dropdownOptionTextActive]}>
                        {option.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
            <View style={styles.filterRow}>
              {timelineFilters.map((filter) => {
                const selected = activeFilter === filter;
                return (
                  <Pressable
                    key={filter}
                    onPress={() => setSnapshot((current) => ({ ...current, activeFilter: filter }))}
                    style={[styles.filterChip, selected && styles.filterChipActive]}>
                    <Text style={[styles.filterText, selected && styles.filterTextActive]}>{filter}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.denseEventList}>
              {filteredEvents.length === 0 ? (
                <Text style={styles.emptyListText}>No events match this timeline view.</Text>
              ) : filteredEvents.map((event) => (
                <View key={event.id} style={styles.denseEventRow}>
                  <Text style={styles.eventTimeColumn}>{event.time}</Text>
                  <View style={[styles.eventIconBubble, { backgroundColor: toneMuted(theme, event.tone) }]}>
                    <MaterialCommunityIcons
                      name={event.icon}
                      size={18}
                      color={toneColor(theme, event.tone)}
                    />
                  </View>
                  <View style={styles.eventDetail}>
                    <Text style={styles.eventTitle}>{event.title}</Text>
                    <Text style={styles.eventMeta}>{event.detail ?? event.category ?? 'Routine event'}</Text>
                  </View>
                  <Text style={styles.actorChip}>{event.actor ?? 'You'}</Text>
                </View>
              ))}
            </View>
            <Pressable
              onPress={() => {
                setSnapshot((current) => ({
                  ...current,
                  activeTab: 'routine',
                  notice: 'Choose a quick action to add an event.',
                }));
              }}
              style={({ pressed }) => [styles.addEventButton, pressed && styles.pressed]}>
              <MaterialCommunityIcons name="plus" size={20} color={theme.name === 'dark' ? '#171717' : '#FFFFFF'} />
              <Text style={styles.addEventText}>Add Event</Text>
            </Pressable>
          </>
        )}

        {activeTab === 'medical' && (
          <>
            <View style={styles.pageHeader}>
              <Text style={styles.pageTitle}>Medical Records</Text>
              <Text style={styles.pageSubtitle}>Vaccines, vet visits, medication, and notes</Text>
            </View>
            {nextMedicalRecord && (
              <View style={styles.medicalSummary}>
                <View style={styles.medicalSummaryIcon}>
                  <MaterialCommunityIcons name="calendar-alert" size={22} color={theme.primary} />
                </View>
                <View style={styles.eventDetail}>
                  <Text style={styles.sectionEyebrow}>Next Due</Text>
                  <Text style={styles.eventTitle}>{nextMedicalRecord.title}</Text>
                  <Text style={styles.eventMeta}>{nextMedicalRecord.nextDue}</Text>
                </View>
              </View>
            )}
            <View style={styles.settingsGroup}>
              <Text style={styles.sectionEyebrow}>Add Record</Text>
              <View style={styles.segmented}>
                {medicalRecordTypes.map((recordType) => {
                  const selected = snapshot.activeMedicalType === recordType.id;
                  return (
                    <Pressable
                      key={recordType.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        setMedicalForm((current) => ({ ...current, type: recordType.id }));
                        setSnapshot((current) => ({ ...current, activeMedicalType: recordType.id }));
                      }}
                      style={[styles.segment, selected && styles.segmentActive]}>
                      <MaterialCommunityIcons
                        name={recordType.icon}
                        size={16}
                        color={selected ? (theme.name === 'dark' ? '#171717' : '#FFFFFF') : theme.textMuted}
                      />
                      <Text style={[styles.segmentLabel, selected && styles.filterTextActive]}>
                        {recordType.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                onChangeText={(title) => setMedicalForm((current) => ({ ...current, title }))}
                placeholder="Record title"
                placeholderTextColor={theme.textSubtle}
                style={styles.textInput}
                value={medicalForm.title}
              />
              <View style={styles.formActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Choose record date"
                  onPress={() => setDatePickerTarget('date')}
                  style={({ pressed }) => [styles.dateInputButton, styles.flexInput, pressed && styles.pressed]}>
                  <Text style={[styles.dateInputText, !medicalForm.date && styles.placeholderText]}>
                    {medicalForm.date || 'Date'}
                  </Text>
                  <MaterialCommunityIcons name="calendar-month-outline" size={18} color={theme.primary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Choose next due date"
                  onPress={() => setDatePickerTarget('nextDue')}
                  style={({ pressed }) => [styles.dateInputButton, styles.flexInput, pressed && styles.pressed]}>
                  <Text style={[styles.dateInputText, !medicalForm.nextDue && styles.placeholderText]}>
                    {medicalForm.nextDue || 'Next due'}
                  </Text>
                  <MaterialCommunityIcons name="calendar-month-outline" size={18} color={theme.primary} />
                </Pressable>
              </View>
              {datePickerTarget && (
                <NativeDatePicker
                  value={dateFromInput(medicalForm[datePickerTarget])}
                  onPick={handleDatePicked}
                  onDismiss={() => setDatePickerTarget(null)}
                />
              )}
              <TextInput
                onChangeText={(provider) => setMedicalForm((current) => ({ ...current, provider }))}
                placeholder="Clinic or vet"
                placeholderTextColor={theme.textSubtle}
                style={styles.textInput}
                value={medicalForm.provider}
              />
              <TextInput
                multiline
                onChangeText={(notes) => setMedicalForm((current) => ({ ...current, notes }))}
                placeholder="Notes"
                placeholderTextColor={theme.textSubtle}
                style={[styles.textInput, styles.notesInput]}
                value={medicalForm.notes}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Save medical record"
                onPress={saveMedicalRecord}
                style={({ pressed }) => [
                  styles.addEventButton,
                  pressed && styles.pressed,
                  !medicalReady && styles.buttonDisabled,
                ]}>
                <MaterialCommunityIcons name="content-save-outline" size={20} color={theme.name === 'dark' ? '#171717' : '#FFFFFF'} />
                <Text style={styles.addEventText}>Save Record</Text>
              </Pressable>
            </View>
            <View style={styles.denseEventList}>
              {visibleMedicalRecords.length === 0 ? (
                <Text style={styles.emptyListText}>
                  No {medicalTypeLabel(snapshot.activeMedicalType).toLowerCase()} records yet.
                </Text>
              ) : visibleMedicalRecords.map((record) => (
                <View key={record.id} style={styles.medicalRecordRow}>
                  <View style={[styles.eventIconBubble, { backgroundColor: toneMuted(theme, record.tone) }]}>
                    <MaterialCommunityIcons name={record.icon} size={18} color={toneColor(theme, record.tone)} />
                  </View>
                  <View style={styles.eventDetail}>
                    <View style={styles.statTopLine}>
                      <Text style={styles.eventTitle}>{record.title}</Text>
                      <Text style={styles.settingValue}>{record.date}</Text>
                    </View>
                    <Text style={styles.eventMeta}>{record.provider}</Text>
                    <Text style={styles.eventMeta}>{record.notes}</Text>
                    {record.nextDue && <Text style={styles.dueText}>Next due: {record.nextDue}</Text>}
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        {activeTab === 'stats' && (
          <>
            <View style={styles.pageHeader}>
              <Text style={styles.pageTitle}>Weekly Stats</Text>
              <Text style={styles.pageSubtitle}>Based on your logged routine events</Text>
            </View>
            <View style={styles.metricsSection}>
              {computedStats.map((stat) => (
                <View key={stat.id} style={styles.statRow}>
                  <View style={[styles.eventIconBubble, { backgroundColor: toneMuted(theme, stat.tone) }]}>
                    <MaterialCommunityIcons name={stat.icon} size={18} color={toneColor(theme, stat.tone)} />
                  </View>
                  <View style={styles.eventDetail}>
                    <View style={styles.statTopLine}>
                      <Text style={styles.eventTitle}>{stat.label}</Text>
                      <Text style={styles.settingValue}>{stat.value}</Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressBar, { width: `${stat.progress * 100}%` }]} />
                    </View>
                  </View>
                </View>
              ))}
            </View>
            <View style={styles.trendSection}>
              <Text style={styles.sectionEyebrow}>Activity Trend</Text>
              <View style={styles.trendRow}>
                {trendDays.map((day) => (
                  <View key={day.day} style={styles.trendColumn}>
                    <View style={[styles.trendBar, { height: day.value, opacity: day.active ? 1 : 0.55 }]} />
                    <Text style={[styles.trendDay, day.active && styles.trendDayActive]}>{day.day}</Text>
                  </View>
                ))}
              </View>
            </View>
            <View style={styles.insightRow}>
              <MaterialCommunityIcons name="lightbulb-on-outline" size={20} color={theme.primary} />
              <Text style={[styles.noticeText, styles.insightText]}>
                {pottyInsight(events)}
              </Text>
            </View>
          </>
        )}

        {activeTab === 'settings' && (
          <>
            <View style={styles.pageHeader}>
              <Text style={styles.pageTitle}>Settings</Text>
              <Text style={styles.pageSubtitle}>Made for dogs and their busy humans</Text>
            </View>
            <View style={styles.settingsGroup}>
              <Text style={styles.sectionEyebrow}>Cloud Sync</Text>
              <Text style={styles.noticeText}>
                {signedIn ? `${cloud.message} ${cloudTimeline.message}` : cloud.message}
              </Text>
              {signedIn ? (
                <>
                  <View style={styles.settingsRow}>
                    <View style={styles.settingsIcon}>
                      <MaterialCommunityIcons name="cloud-check-outline" size={20} color={theme.primary} />
                    </View>
                    <View style={styles.settingsCopy}>
                      <Text style={styles.eventTitle}>{cloudUser.displayName || 'PupRoutine Account'}</Text>
                      <Text style={styles.settingValue}>{cloudUser.email || cloud.householdId}</Text>
                    </View>
                    <Pressable
                      disabled={cloud.busy}
                      onPress={cloud.signOut}
                      style={({ pressed }) => [
                        styles.smallActionButton,
                        styles.secondaryActionButton,
                        pressed && styles.pressed,
                        cloud.busy && styles.buttonDisabled,
                      ]}>
                      <Text style={styles.secondaryActionText}>Sign Out</Text>
                    </Pressable>
                  </View>
                  <View style={styles.formActions}>
                    <Pressable
                      disabled={cloud.busy}
                      onPress={() => {
                        if (!deleteArmed) {
                          setDeleteArmed(true);
                          return;
                        }

                        void cloud.deleteAccount();
                      }}
                      style={({ pressed }) => [
                        styles.formButton,
                        styles.dangerActionButton,
                        pressed && styles.pressed,
                        cloud.busy && styles.buttonDisabled,
                      ]}>
                      <Text style={styles.dangerActionText}>{deleteArmed ? 'Confirm Delete' : 'Delete Account'}</Text>
                    </Pressable>
                  </View>
                </>
              ) : (
                <View style={styles.accountForm}>
                  <TextInput
                    autoCapitalize="words"
                    autoComplete="name"
                    onChangeText={(displayName) => setAccountForm((current) => ({ ...current, displayName }))}
                    placeholder="Name"
                    placeholderTextColor={theme.textSubtle}
                    style={styles.textInput}
                    value={accountForm.displayName}
                  />
                  <TextInput
                    autoCapitalize="none"
                    autoComplete="email"
                    inputMode="email"
                    onChangeText={(email) => setAccountForm((current) => ({ ...current, email }))}
                    placeholder="Email"
                    placeholderTextColor={theme.textSubtle}
                    style={styles.textInput}
                    value={accountForm.email}
                  />
                  <TextInput
                    autoCapitalize="none"
                    autoComplete="password"
                    onChangeText={(password) => setAccountForm((current) => ({ ...current, password }))}
                    placeholder="Password"
                    placeholderTextColor={theme.textSubtle}
                    secureTextEntry
                    style={styles.textInput}
                    value={accountForm.password}
                  />
                  <View style={styles.formActions}>
                    <Pressable
                      disabled={!authReady}
                      onPress={() => cloud.signIn(accountForm.email, accountForm.password)}
                      style={({ pressed }) => [
                        styles.formButton,
                        styles.secondaryActionButton,
                        pressed && styles.pressed,
                        !authReady && styles.buttonDisabled,
                      ]}>
                      <Text style={styles.secondaryActionText}>Sign In</Text>
                    </Pressable>
                    <Pressable
                      disabled={!authReady}
                      onPress={() =>
                        cloud.createAccount(accountForm.email, accountForm.password, accountForm.displayName)
                      }
                      style={({ pressed }) => [
                        styles.formButton,
                        styles.primaryActionButton,
                        pressed && styles.pressed,
                        !authReady && styles.buttonDisabled,
                      ]}>
                      <Text style={styles.primaryActionText}>Create</Text>
                    </Pressable>
                  </View>
                  <Pressable
                    disabled={cloud.busy || accountForm.email.trim().length === 0}
                    onPress={() => cloud.resetPassword(accountForm.email)}
                    style={({ pressed }) => [
                      styles.smallActionButton,
                      styles.secondaryActionButton,
                      pressed && styles.pressed,
                      (cloud.busy || accountForm.email.trim().length === 0) && styles.buttonDisabled,
                    ]}>
                    <Text style={styles.secondaryActionText}>Reset Password</Text>
                  </Pressable>
                </View>
              )}
            </View>
            {settingGroups.map((group) => (
              <View key={group.title} style={styles.settingsGroup}>
                <Text style={styles.sectionEyebrow}>{group.title}</Text>
                {group.rows.map((row) => (
                  <Pressable
                    key={row.id}
                    onPress={() => handleSettingsRow(row.id, row.label)}
                    style={({ pressed }) => [styles.settingsRow, pressed && styles.pressed]}>
                    <View style={styles.settingsIcon}>
                      <MaterialCommunityIcons name={row.icon} size={20} color={theme.primary} />
                    </View>
                    <View style={styles.settingsCopy}>
                      <Text style={styles.eventTitle}>{row.label}</Text>
                      <Text style={styles.settingValue}>
                        {settingsValue(row.id, row.value, {
                          signedIn,
                          householdId: cloud.householdId,
                          dogId: cloud.dogId,
                          remindersEnabled: snapshot.remindersEnabled,
                          notificationsEnabled: snapshot.notificationsEnabled,
                          eventsCount: snapshot.events.length,
                          medicalCount: snapshot.medicalRecords.length,
                          subscriptionPremium: subscription.premium,
                        })}
                      </Text>
                    </View>
                    {settingsKind(row.id, row.kind, snapshot) === 'chevron' ? (
                      <MaterialCommunityIcons name="chevron-right" size={22} color={theme.textSubtle} />
                    ) : (
                      <View style={[styles.toggleTrack, settingsKind(row.id, row.kind, snapshot) === 'toggle-on' && styles.toggleTrackOn]}>
                        <View style={[styles.toggleThumb, settingsKind(row.id, row.kind, snapshot) === 'toggle-on' && styles.toggleThumbOn]} />
                      </View>
                    )}
                  </Pressable>
                ))}
              </View>
            ))}
            {selectedSettingsPanel && (
              <View style={styles.settingsPanel}>
                <View style={styles.statTopLine}>
                  <Text style={styles.eventTitle}>{settingsPanelTitle(selectedSettingsPanel)}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close settings panel"
                    onPress={() => setSnapshot((current) => ({ ...current, activeSettingsPanel: null }))}
                    style={({ pressed }) => [styles.iconOnlyButton, pressed && styles.pressed]}>
                    <MaterialCommunityIcons name="close" size={18} color={theme.textMuted} />
                  </Pressable>
                </View>
                <Text style={styles.eventMeta}>
                  {settingsPanelCopy(selectedSettingsPanel, {
                    signedIn,
                    email: cloudUser?.email ?? '',
                    householdId: cloud.householdId,
                    dogId: cloud.dogId,
                    eventsCount: snapshot.events.length,
                    medicalCount: snapshot.medicalRecords.length,
                    remindersEnabled: snapshot.remindersEnabled,
                    notificationsEnabled: snapshot.notificationsEnabled,
                    subscriptionMessage: subscription.message,
                    subscriptionPremium: subscription.premium,
                  })}
                </Text>
                {selectedSettingsPanel === 'subscription' && (
                  <View style={styles.subscriptionStack}>
                    {subscription.packages.map((item) => (
                      <Pressable
                        key={item.id}
                        accessibilityRole="button"
                        disabled={subscriptionBusy}
                        onPress={() => purchasePremium(item.id)}
                        style={({ pressed }) => [
                          styles.subscriptionPlan,
                          pressed && styles.pressed,
                          subscriptionBusy && styles.buttonDisabled,
                        ]}>
                        <View style={styles.settingsCopy}>
                          <Text style={styles.eventTitle}>{item.title}</Text>
                          <Text style={styles.eventMeta}>{item.description}</Text>
                        </View>
                        <Text style={styles.subscriptionPrice}>{item.price}</Text>
                      </Pressable>
                    ))}
                    <View style={styles.formActions}>
                      <Pressable
                        accessibilityRole="button"
                        disabled={subscriptionBusy}
                        onPress={refreshSubscriptionPanel}
                        style={({ pressed }) => [
                          styles.formButton,
                          styles.secondaryActionButton,
                          pressed && styles.pressed,
                          subscriptionBusy && styles.buttonDisabled,
                        ]}>
                        <Text style={styles.secondaryActionText}>Refresh</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        disabled={subscriptionBusy || !subscription.configured}
                        onPress={restorePremium}
                        style={({ pressed }) => [
                          styles.formButton,
                          styles.primaryActionButton,
                          pressed && styles.pressed,
                          (subscriptionBusy || !subscription.configured) && styles.buttonDisabled,
                        ]}>
                        <Text style={styles.primaryActionText}>Restore</Text>
                      </Pressable>
                    </View>
                  </View>
                )}
              </View>
            )}
            <View style={styles.settingsGroup}>
              <Text style={styles.sectionEyebrow}>Appearance</Text>
              <View style={styles.segmented}>
                {(['light', 'dark'] as const).map((mode) => (
                  <Pressable
                    key={mode}
                    onPress={() => setSnapshot((current) => ({ ...current, selectedTheme: mode }))}
                    style={[styles.segment, selectedTheme === mode && styles.segmentActive]}>
                    <Text style={[styles.filterText, selectedTheme === mode && styles.filterTextActive]}>
                      {mode === 'light' ? 'Light' : 'Dark'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {activeTab === 'routine' && <View style={styles.reminderWrap}>
        <View style={styles.reminder}>
          <View style={styles.reminderIcon}>
            <MaterialCommunityIcons name="bell-outline" size={20} color={theme.primary} />
          </View>
          <View style={styles.reminderTextBlock}>
            <Text style={styles.reminderEyebrow}>Up Next</Text>
            <Text style={styles.reminderTitle}>Dinner at 8:00 PM</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Log dinner reminder"
            onPress={logDinner}
            style={({ pressed }) => [styles.doneButton, reminderDone && styles.doneButtonLogged, pressed && styles.pressed]}>
            <Text style={styles.doneText}>{reminderDone ? 'Logged' : 'Done'}</Text>
          </Pressable>
        </View>
      </View>}

      <SafeAreaView edges={['bottom']} style={styles.navSafeArea}>
        <View style={styles.nav}>
          {navItems.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => {
                setSnapshot((current) => ({
                  ...current,
                  activeTab: item.id,
                  notice: `${item.label} view selected.`,
                }));
              }}
              style={[styles.navItem, activeTab === item.id && styles.navItemActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: activeTab === item.id }}>
              <MaterialCommunityIcons
                name={item.icon}
                size={23}
                color={activeTab === item.id ? theme.primary : theme.textSubtle}
              />
              <Text style={[styles.navLabel, activeTab === item.id && styles.navLabelActive]}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </View>
  );
}

function eventFromAction(action: RoutineAction): RoutineEvent {
  const titles: Record<string, string> = {
    fed: 'You fed Bruno',
    walked: 'You walked Bruno',
    potty: 'Bruno potty logged',
    played: 'Play time logged',
    groomed: 'Grooming logged',
    medicine: 'Medicine given',
  };

  return withEventDefaults({
    id: `${action.id}-${Date.now()}`,
    time: formatEventTime(new Date()),
    title: titles[action.id] ?? `${action.label} logged`,
    icon: action.icon,
    tone: action.tone,
  }, categoryFromAction(action.id));
}

function withEventDefaults(event: RoutineEvent, category: NonNullable<RoutineEvent['category']>): RoutineEvent {
  const now = Date.now();

  return {
    ...event,
    actor: event.actor ?? 'You',
    category: event.category ?? category,
    dateKey: event.dateKey ?? dateKeyFromDate(new Date(now)),
    detail: event.detail ?? category,
    loggedAt: event.loggedAt ?? now,
  };
}

function categoryFromAction(actionId: string): NonNullable<RoutineEvent['category']> {
  if (actionId === 'fed') return 'Meals';
  if (actionId === 'walked') return 'Walks';
  if (actionId === 'potty') return 'Potty';
  if (actionId === 'medicine') return 'Medicine';
  return 'Care';
}

function dateKeyFromDate(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function formatEventTime(date: Date) {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatInputDate(date: Date) {
  return date.toLocaleDateString([], { month: 'short', day: '2-digit', year: 'numeric' });
}

function dateFromInput(value: string) {
  if (!value) return new Date();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function buildTimelineDateOptions(events: RoutineEvent[], todayKey: string, yesterdayKey: string) {
  const eventDates = Array.from(
    new Set(events.map((event) => event.dateKey).filter((dateKey): dateKey is string => Boolean(dateKey)))
  ).filter((dateKey) => dateKey !== todayKey && dateKey !== yesterdayKey);

  return [
    { id: 'today', label: 'Today' },
    { id: 'yesterday', label: 'Yesterday' },
    ...eventDates.map((dateKey) => ({ id: dateKey, label: formatDateKey(dateKey) })),
    { id: 'all', label: 'All dates' },
  ];
}

function timelineSubtitle(activeDate: string, todayKey: string, yesterdayKey: string) {
  if (activeDate === 'today') return formatDateKey(todayKey);
  if (activeDate === 'yesterday') return `Yesterday, ${formatDateKey(yesterdayKey)}`;
  if (activeDate === 'all') return 'All logged dates';
  return formatDateKey(activeDate);
}

function formatDateKey(dateKey: string) {
  const parsed = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return parsed.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

function buildCounts(events: RoutineEvent[]) {
  return {
    meals: events.filter((event) => event.category === 'Meals').length,
    walks: events.filter((event) => event.category === 'Walks').length,
    potty: events.filter((event) => event.category === 'Potty').length,
  };
}

function buildStats(events: RoutineEvent[]) {
  const counts = buildCounts(events);
  const medicine = events.filter((event) => event.category === 'Medicine').length;
  const max = Math.max(counts.meals, counts.walks, counts.potty, medicine, 1);

  return [
    { id: 'meals', label: 'Meals', value: `${counts.meals}`, icon: 'silverware-fork-knife' as const, tone: 'primary' as const, progress: counts.meals / max },
    { id: 'walks', label: 'Walks', value: `${counts.walks}`, icon: 'walk' as const, tone: 'blue' as const, progress: counts.walks / max },
    { id: 'potty', label: 'Potty Breaks', value: `${counts.potty}`, icon: 'water' as const, tone: 'orange' as const, progress: counts.potty / max },
    { id: 'medicine', label: 'Medicine', value: `${medicine}`, icon: 'pill' as const, tone: 'red' as const, progress: medicine / max },
  ];
}

function buildTrendDays(events: RoutineEvent[]) {
  const now = new Date();

  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(now, index - 6);
    const key = dateKeyFromDate(date);
    const value = events.filter((event) => (event.dateKey ?? key) === key).length;

    return {
      day: date.toLocaleDateString([], { weekday: 'short' }).slice(0, 3),
      value: Math.max(20, value * 18),
      active: key === dateKeyFromDate(now),
    };
  });
}

function pottyInsight(events: RoutineEvent[]) {
  const pottyEvents = events.filter((event) => event.category === 'Potty');
  if (pottyEvents.length === 0) return 'No potty pattern yet. Log a few breaks and PupRoutine will summarize the rhythm.';
  if (pottyEvents.length === 1) return 'One potty break logged. A few more entries will make the timing pattern clearer.';
  return `${pottyEvents.length} potty breaks logged. Keep logging to build a reliable household pattern.`;
}

function medicalTypeLabel(type: MedicalRecordType) {
  return medicalRecordTypes.find((recordType) => recordType.id === type)?.label ?? 'Medical';
}

function settingsKind(
  id: string,
  fallback: 'chevron' | 'toggle-on' | 'toggle-off',
  snapshot: { remindersEnabled: boolean; notificationsEnabled: boolean }
) {
  if (id === 'reminders') return snapshot.remindersEnabled ? 'toggle-on' : 'toggle-off';
  if (id === 'notifications') return snapshot.notificationsEnabled ? 'toggle-on' : 'toggle-off';
  return fallback;
}

function settingsValue(
  id: string,
  fallback: string,
  state: {
    signedIn: boolean;
    householdId: string | null;
    dogId: string | null;
    remindersEnabled: boolean;
    notificationsEnabled: boolean;
    eventsCount: number;
    medicalCount: number;
    subscriptionPremium: boolean;
  }
) {
  if (id === 'members') return state.signedIn ? 'Signed-in household' : 'Sign in first';
  if (id === 'dogs') return state.dogId ?? 'Bruno';
  if (id === 'medical') return `${state.medicalCount} records`;
  if (id === 'reminders') return state.remindersEnabled ? 'On' : 'Off';
  if (id === 'notifications') return state.notificationsEnabled ? 'On' : 'Off';
  if (id === 'sync') return state.signedIn ? 'On' : 'Sign in';
  if (id === 'subscription') return state.subscriptionPremium ? 'Premium' : 'Free plan';
  if (id === 'export') return `${state.eventsCount + state.medicalCount} records`;
  return fallback;
}

function settingsPanelTitle(panel: string) {
  const titles: Record<string, string> = {
    members: 'Household Members',
    dogs: 'Dogs',
    notifications: 'Notifications',
    sync: 'Cloud Sync',
    subscription: 'Subscription',
    export: 'Data Export',
  };

  return titles[panel] ?? 'Settings';
}

function settingsPanelCopy(
  panel: string,
  state: {
    signedIn: boolean;
    email: string;
    householdId: string | null;
    dogId: string | null;
    eventsCount: number;
    medicalCount: number;
    remindersEnabled: boolean;
    notificationsEnabled: boolean;
    subscriptionMessage: string;
    subscriptionPremium: boolean;
  }
) {
  if (panel === 'members') return state.signedIn ? `Owner account: ${state.email || 'Signed in'}. Household invites are next.` : 'Sign in to prepare your household.';
  if (panel === 'dogs') return `Active dog profile: ${state.dogId ?? 'Bruno'}. Multi-dog support is ready for the next release.`;
  if (panel === 'notifications') return state.notificationsEnabled ? 'Notification preference is on in PupRoutine.' : 'Notification preference is off in PupRoutine.';
  if (panel === 'sync') return state.signedIn ? `Cloud sync is connected to ${state.householdId}.` : 'Sign in above to enable cloud sync.';
  if (panel === 'subscription') {
    return state.subscriptionPremium ? 'Premium is active for this account.' : state.subscriptionMessage;
  }
  if (panel === 'export') return `Export snapshot: ${state.eventsCount} timeline events and ${state.medicalCount} medical records.`;
  return 'Setting opened.';
}

function subscriptionErrorMessage(error: unknown) {
  if (typeof error === 'object' && error && 'userCancelled' in error && error.userCancelled) {
    return 'Purchase cancelled.';
  }

  if (error instanceof Error && error.message) return error.message;

  return 'Subscription service is not ready yet.';
}

function summaryLabel(id: string, counts: { meals: number; walks: number; potty: number }) {
  if (id === 'meals') return `${counts.meals} meals`;
  if (id === 'walks') return `${counts.walks} walks`;
  if (id === 'potty') return `${counts.potty} potty`;
  return id;
}

function toneColor(theme: PupTheme, tone: 'primary' | 'blue' | 'orange' | 'red') {
  if (tone === 'blue') return theme.blue;
  if (tone === 'orange') return theme.orange;
  if (tone === 'red') return theme.red;
  return theme.primary;
}

function toneMuted(theme: PupTheme, tone: 'primary' | 'blue' | 'orange' | 'red') {
  if (tone === 'blue') return theme.blueMuted;
  if (tone === 'orange') return theme.orangeMuted;
  if (tone === 'red') return theme.redMuted;
  return theme.primaryMuted;
}

function chipStyle(theme: PupTheme, tone: 'primary' | 'blue' | 'orange' | 'red') {
  return {
    backgroundColor: toneMuted(theme, tone),
    borderColor: toneMuted(theme, tone),
  };
}

function createStyles(theme: PupTheme) {
  return StyleSheet.create({
    app: {
      flex: 1,
      backgroundColor: theme.background,
    },
    headerSafeArea: {
      backgroundColor: theme.navBackground,
      borderBottomColor: theme.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    header: {
      minHeight: 64,
      paddingHorizontal: stitchSpacing.lg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    dogIdentity: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: stitchSpacing.md,
      minWidth: 0,
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: stitchRadius.full,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.surfaceMuted,
    },
    brand: {
      color: theme.name === 'light' ? theme.primary : theme.text,
      fontSize: theme.name === 'light' ? 20 : 18,
      fontWeight: '800',
      lineHeight: 24,
    },
    subtitle: {
      color: theme.textMuted,
      fontSize: 12,
      fontWeight: '600',
      marginTop: 2,
    },
    themeButton: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.name === 'light' ? stitchRadius.full : stitchRadius.md,
    },
    content: {
      paddingHorizontal: stitchSpacing.lg,
      paddingTop: stitchSpacing.xl,
      paddingBottom: 170,
      gap: theme.name === 'light' ? stitchSpacing.xl : stitchSpacing.xxl,
      alignSelf: 'center',
      width: '100%',
      maxWidth: 520,
    },
    summaryCard: {
      backgroundColor: theme.name === 'light' ? theme.surface : 'transparent',
      borderWidth: theme.name === 'light' ? StyleSheet.hairlineWidth : 0,
      borderColor: theme.border,
      borderRadius: stitchRadius.md,
      padding: theme.name === 'light' ? stitchSpacing.lg : 0,
      gap: stitchSpacing.sm,
    },
    sectionEyebrow: {
      color: theme.textSubtle,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0,
      marginBottom: stitchSpacing.md,
    },
    sectionTitle: {
      color: theme.text,
      fontSize: 18,
      lineHeight: 24,
      fontWeight: '800',
      marginBottom: stitchSpacing.md,
    },
    summaryRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: stitchSpacing.sm,
    },
    summaryChip: {
      minHeight: 32,
      borderRadius: stitchRadius.sm,
      borderWidth: StyleSheet.hairlineWidth,
      paddingHorizontal: stitchSpacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    summaryText: {
      fontSize: 14,
      fontWeight: '700',
    },
    noticeText: {
      color: theme.textMuted,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '600',
      marginTop: stitchSpacing.sm,
    },
    insightText: {
      flex: 1,
      minWidth: 0,
      flexShrink: 1,
      marginTop: 0,
    },
    actionGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: stitchSpacing.md,
    },
    actionButton: {
      height: 112,
      borderRadius: stitchRadius.md,
      borderWidth: StyleSheet.hairlineWidth,
      alignItems: 'center',
      justifyContent: 'center',
      gap: stitchSpacing.sm,
      padding: stitchSpacing.lg,
      position: 'relative',
      width: '47.8%',
      minWidth: 150,
      flexGrow: 1,
    },
    actionButtonReady: {
      backgroundColor: theme.surface,
      borderColor: theme.name === 'light' ? '#BBF7D0' : theme.border,
    },
    actionButtonLocked: {
      backgroundColor: theme.disabledSurface,
      borderColor: theme.border,
      opacity: 0.82,
    },
    lockIcon: {
      position: 'absolute',
      right: stitchSpacing.sm,
      top: stitchSpacing.sm,
    },
    actionLabel: {
      color: theme.name === 'light' ? theme.primary : theme.text,
      fontSize: 14,
      fontWeight: '800',
    },
    actionHelper: {
      color: theme.disabledText,
      fontSize: 10,
      lineHeight: 12,
      textAlign: 'center',
      maxWidth: 112,
    },
    disabledText: {
      color: theme.disabledText,
    },
    timelineSection: {
      gap: stitchSpacing.sm,
    },
    timelineTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    viewAll: {
      color: theme.primary,
      fontSize: 14,
      fontWeight: '700',
      marginBottom: stitchSpacing.md,
    },
    timelineList: {
      borderLeftWidth: theme.name === 'dark' ? 2 : StyleSheet.hairlineWidth,
      borderLeftColor: theme.border,
      marginLeft: stitchSpacing.md,
      gap: stitchSpacing.xl,
      paddingBottom: stitchSpacing.xl,
    },
    timelineItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginLeft: -13,
    },
    timelineDot: {
      width: theme.name === 'light' ? 26 : 14,
      height: theme.name === 'light' ? 26 : 14,
      borderRadius: stitchRadius.full,
      borderWidth: theme.name === 'light' ? 2 : 3,
      backgroundColor: theme.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    timelineCopy: {
      flex: 1,
      marginLeft: stitchSpacing.md,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: stitchSpacing.md,
    },
    eventTitle: {
      color: theme.name === 'light' ? '#262626' : theme.text,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '700',
      flexShrink: 1,
    },
    eventTime: {
      color: theme.textMuted,
      fontSize: 12,
      fontWeight: '700',
    },
    emptyText: {
      color: theme.textMuted,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '600',
      paddingLeft: stitchSpacing.lg,
    },
    reminderWrap: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 70,
      paddingHorizontal: stitchSpacing.lg,
      alignItems: 'center',
    },
    reminder: {
      width: '100%',
      maxWidth: 520,
      minHeight: 64,
      borderRadius: stitchRadius.md,
      backgroundColor: theme.reminderBackground,
      borderWidth: theme.name === 'dark' ? StyleSheet.hairlineWidth : 0,
      borderColor: theme.border,
      padding: stitchSpacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: stitchSpacing.md,
      ...Platform.select({
        web: {
          boxShadow:
            theme.name === 'dark'
              ? '0 -4px 20px rgba(0, 0, 0, 0.4)'
              : '0 8px 18px rgba(0, 0, 0, 0.18)',
        },
        default: {
          elevation: 4,
        },
      }),
    },
    reminderIcon: {
      width: 36,
      height: 36,
      borderRadius: stitchRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.name === 'light' ? '#262626' : theme.primaryMuted,
    },
    reminderTextBlock: {
      flex: 1,
      minWidth: 0,
    },
    reminderEyebrow: {
      color: theme.name === 'light' ? '#A3A3A3' : theme.textMuted,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
    },
    reminderTitle: {
      color: theme.reminderText,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '700',
    },
    doneButton: {
      minHeight: 32,
      paddingHorizontal: stitchSpacing.lg,
      borderRadius: stitchRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.name === 'light' ? '#FFFFFF' : theme.primary,
    },
    doneButtonLogged: {
      opacity: 0.76,
    },
    doneText: {
      color: theme.name === 'light' ? '#171717' : '#171717',
      fontSize: 14,
      fontWeight: '800',
    },
    pageHeader: {
      gap: stitchSpacing.xs,
    },
    pageTitle: {
      color: theme.text,
      fontSize: 28,
      lineHeight: 34,
      fontWeight: '800',
    },
    pageSubtitle: {
      color: theme.textMuted,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '600',
    },
    filterRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: stitchSpacing.sm,
    },
    dropdownWrap: {
      position: 'relative',
      zIndex: 2,
    },
    dropdownButton: {
      minHeight: 44,
      borderRadius: stitchRadius.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      paddingHorizontal: stitchSpacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: stitchSpacing.sm,
    },
    dropdownText: {
      flex: 1,
      color: theme.text,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '800',
    },
    dropdownMenu: {
      marginTop: stitchSpacing.xs,
      borderRadius: stitchRadius.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      overflow: 'hidden',
    },
    dropdownOption: {
      minHeight: 42,
      justifyContent: 'center',
      paddingHorizontal: stitchSpacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
    },
    dropdownOptionText: {
      color: theme.textMuted,
      fontSize: 14,
      fontWeight: '700',
    },
    dropdownOptionTextActive: {
      color: theme.primary,
    },
    filterChip: {
      minHeight: 34,
      borderRadius: stitchRadius.sm,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      paddingHorizontal: stitchSpacing.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    filterChipActive: {
      borderColor: theme.primary,
      backgroundColor: theme.primary,
    },
    filterText: {
      color: theme.textMuted,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '800',
    },
    filterTextActive: {
      color: theme.name === 'dark' ? '#171717' : '#FFFFFF',
    },
    denseEventList: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.border,
    },
    emptyListText: {
      color: theme.textMuted,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '600',
      paddingVertical: stitchSpacing.lg,
    },
    denseEventRow: {
      minHeight: 72,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: stitchSpacing.md,
      paddingVertical: stitchSpacing.md,
    },
    eventTimeColumn: {
      width: 58,
      color: theme.textMuted,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '800',
    },
    eventIconBubble: {
      width: 36,
      height: 36,
      borderRadius: stitchRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    eventDetail: {
      flex: 1,
      minWidth: 0,
      gap: 3,
    },
    eventMeta: {
      color: theme.textMuted,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
    },
    actorChip: {
      color: theme.primary,
      backgroundColor: theme.primaryMuted,
      borderRadius: stitchRadius.sm,
      overflow: 'hidden',
      paddingHorizontal: stitchSpacing.sm,
      paddingVertical: stitchSpacing.xs,
      fontSize: 11,
      lineHeight: 14,
      fontWeight: '800',
    },
    addEventButton: {
      minHeight: 48,
      borderRadius: stitchRadius.md,
      backgroundColor: theme.primary,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: stitchSpacing.sm,
    },
    addEventText: {
      color: theme.name === 'dark' ? '#171717' : '#FFFFFF',
      fontSize: 15,
      lineHeight: 20,
      fontWeight: '800',
    },
    metricsSection: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.border,
    },
    statRow: {
      minHeight: 74,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: stitchSpacing.md,
      paddingVertical: stitchSpacing.md,
    },
    statTopLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: stitchSpacing.md,
    },
    progressTrack: {
      height: 7,
      borderRadius: stitchRadius.full,
      backgroundColor: theme.name === 'dark' ? '#404040' : '#E5E5E5',
      overflow: 'hidden',
    },
    progressBar: {
      height: '100%',
      borderRadius: stitchRadius.full,
      backgroundColor: theme.primary,
    },
    trendSection: {
      backgroundColor: theme.name === 'light' ? theme.surface : 'transparent',
      borderWidth: theme.name === 'light' ? StyleSheet.hairlineWidth : 0,
      borderColor: theme.border,
      borderRadius: stitchRadius.md,
      padding: theme.name === 'light' ? stitchSpacing.lg : 0,
    },
    trendRow: {
      height: 116,
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: stitchSpacing.sm,
    },
    trendColumn: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: stitchSpacing.sm,
    },
    trendBar: {
      width: '100%',
      maxWidth: 30,
      minHeight: 20,
      borderRadius: stitchRadius.sm,
      backgroundColor: theme.primary,
    },
    trendDay: {
      color: theme.textMuted,
      fontSize: 11,
      lineHeight: 14,
      fontWeight: '800',
    },
    trendDayActive: {
      color: theme.primary,
    },
    insightRow: {
      borderRadius: stitchRadius.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.primary,
      backgroundColor: theme.primaryMuted,
      padding: stitchSpacing.md,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: stitchSpacing.md,
    },
    medicalSummary: {
      minHeight: 74,
      borderRadius: stitchRadius.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.primary,
      backgroundColor: theme.primaryMuted,
      padding: stitchSpacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: stitchSpacing.md,
    },
    medicalSummaryIcon: {
      width: 42,
      height: 42,
      borderRadius: stitchRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.surface,
    },
    medicalRecordRow: {
      minHeight: 88,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: stitchSpacing.md,
      paddingVertical: stitchSpacing.md,
    },
    dueText: {
      color: theme.primary,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '800',
    },
    settingsGroup: {
      gap: stitchSpacing.sm,
    },
    settingsRow: {
      minHeight: 58,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: stitchSpacing.md,
      paddingVertical: stitchSpacing.sm,
    },
    settingsIcon: {
      width: 36,
      height: 36,
      borderRadius: stitchRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primaryMuted,
    },
    settingsCopy: {
      flex: 1,
      minWidth: 0,
    },
    accountForm: {
      gap: stitchSpacing.sm,
    },
    textInput: {
      minHeight: 46,
      borderRadius: stitchRadius.sm,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      color: theme.text,
      paddingHorizontal: stitchSpacing.md,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '700',
    },
    dateInputButton: {
      minHeight: 46,
      borderRadius: stitchRadius.sm,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      paddingHorizontal: stitchSpacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: stitchSpacing.sm,
    },
    dateInputText: {
      flex: 1,
      color: theme.text,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '700',
    },
    placeholderText: {
      color: theme.textSubtle,
    },
    flexInput: {
      flex: 1,
      minWidth: 0,
    },
    notesInput: {
      minHeight: 82,
      paddingTop: stitchSpacing.md,
      textAlignVertical: 'top',
    },
    formActions: {
      flexDirection: 'row',
      gap: stitchSpacing.sm,
    },
    formButton: {
      flex: 1,
      minHeight: 44,
      borderRadius: stitchRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: stitchSpacing.md,
    },
    smallActionButton: {
      minHeight: 34,
      borderRadius: stitchRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: stitchSpacing.md,
    },
    primaryActionButton: {
      backgroundColor: theme.primary,
    },
    secondaryActionButton: {
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.surface,
    },
    dangerActionButton: {
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.red,
      backgroundColor: theme.redMuted,
    },
    primaryActionText: {
      color: theme.name === 'dark' ? '#171717' : '#FFFFFF',
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '800',
    },
    secondaryActionText: {
      color: theme.primary,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '800',
    },
    dangerActionText: {
      color: theme.red,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '800',
    },
    buttonDisabled: {
      opacity: 0.48,
    },
    settingValue: {
      color: theme.textMuted,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '700',
    },
    settingsPanel: {
      borderRadius: stitchRadius.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      padding: stitchSpacing.md,
      gap: stitchSpacing.sm,
    },
    subscriptionStack: {
      gap: stitchSpacing.sm,
    },
    subscriptionPlan: {
      minHeight: 68,
      borderRadius: stitchRadius.sm,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.surfaceMuted,
      padding: stitchSpacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: stitchSpacing.md,
    },
    subscriptionPrice: {
      color: theme.primary,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '800',
    },
    iconOnlyButton: {
      width: 32,
      height: 32,
      borderRadius: stitchRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.surfaceMuted,
    },
    toggleTrack: {
      width: 42,
      height: 24,
      borderRadius: stitchRadius.full,
      backgroundColor: theme.border,
      padding: 3,
      justifyContent: 'center',
    },
    toggleTrackOn: {
      backgroundColor: theme.primary,
    },
    toggleThumb: {
      width: 18,
      height: 18,
      borderRadius: stitchRadius.full,
      backgroundColor: theme.surface,
    },
    toggleThumbOn: {
      alignSelf: 'flex-end',
      backgroundColor: theme.name === 'dark' ? '#171717' : '#FFFFFF',
    },
    segmented: {
      minHeight: 44,
      borderRadius: stitchRadius.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      flexDirection: 'row',
      padding: stitchSpacing.xs,
      gap: stitchSpacing.xs,
    },
    segment: {
      flex: 1,
      borderRadius: stitchRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 4,
      paddingHorizontal: 4,
    },
    segmentActive: {
      backgroundColor: theme.primary,
    },
    segmentLabel: {
      color: theme.textMuted,
      fontSize: 11,
      lineHeight: 14,
      fontWeight: '800',
    },
    navSafeArea: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.navBackground,
      borderTopColor: theme.border,
      borderTopWidth: StyleSheet.hairlineWidth,
    },
    nav: {
      minHeight: 64,
      paddingHorizontal: stitchSpacing.lg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      gap: stitchSpacing.sm,
    },
    navItem: {
      width: 74,
      minHeight: 52,
      borderRadius: theme.name === 'dark' ? 12 : 0,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      backgroundColor: 'transparent',
    },
    navItemActive: {
      backgroundColor: theme.name === 'dark' ? theme.surface : 'transparent',
    },
    navLabel: {
      color: theme.textSubtle,
      fontSize: 10,
      lineHeight: 12,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0,
    },
    navLabelActive: {
      color: theme.primary,
    },
    pressed: {
      opacity: 0.7,
      transform: [{ scale: 0.98 }],
    },
  });
}

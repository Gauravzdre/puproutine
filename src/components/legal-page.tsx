import { Link } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { stitchRadius, stitchSpacing, stitchThemes } from '@/design/stitch';

type LegalSection = {
  title: string;
  body: string[];
};

type LegalPageProps = {
  title: string;
  eyebrow: string;
  updated: string;
  sections: LegalSection[];
};

export function LegalPage({ title, eyebrow, updated, sections }: LegalPageProps) {
  const theme = stitchThemes.light;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.eyebrow, { color: theme.primary }]}>{eyebrow}</Text>
          <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
          <Text style={[styles.updated, { color: theme.textMuted }]}>Effective date: {updated}</Text>
        </View>

        <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {sections.map((section) => (
            <View key={section.title} style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{section.title}</Text>
              {section.body.map((paragraph) => (
                <Text key={paragraph} style={[styles.body, { color: theme.textMuted }]}>
                  {paragraph}
                </Text>
              ))}
            </View>
          ))}
        </View>

        <View style={styles.footerLinks}>
          <Link href="/" style={[styles.link, { color: theme.primary }]}>
            App
          </Link>
          <Link href="/privacy" style={[styles.link, { color: theme.primary }]}>
            Privacy
          </Link>
          <Link href="/terms" style={[styles.link, { color: theme.primary }]}>
            Terms
          </Link>
          <Link href="/support" style={[styles.link, { color: theme.primary }]}>
            Support
          </Link>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: stitchSpacing.xl,
    paddingVertical: stitchSpacing.xxl,
    gap: stitchSpacing.xl,
  },
  header: {
    gap: stitchSpacing.sm,
  },
  eyebrow: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0,
  },
  title: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '800',
  },
  updated: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  panel: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: stitchRadius.md,
    padding: stitchSpacing.xl,
    gap: stitchSpacing.xl,
  },
  section: {
    gap: stitchSpacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '600',
  },
  footerLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: stitchSpacing.lg,
    paddingBottom: stitchSpacing.xl,
  },
  link: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
});

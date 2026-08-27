import { LegalPage } from '@/components/legal-page';

export default function SupportScreen() {
  return (
    <LegalPage
      eyebrow="PupRoutine"
      title="Support"
      updated="August 4, 2026"
      sections={[
        {
          title: 'Contact',
          body: [
            'For app support, account help, privacy requests, and Play review questions, contact grvbhardwaj2497@gmail.com.',
          ],
        },
        {
          title: 'Reviewer Access',
          body: [
            'Google Play reviewers can sign in from the Settings tab using the reviewer email and password provided in Play Console sign-in details.',
          ],
        },
        {
          title: 'Pet Care Scope',
          body: [
            'PupRoutine helps households coordinate dog care and keep pet records. It does not provide veterinary diagnosis, treatment advice, or emergency pet care services.',
          ],
        },
      ]}
    />
  );
}

import { LegalPage } from '@/components/legal-page';

export default function TermsScreen() {
  return (
    <LegalPage
      eyebrow="PupRoutine"
      title="Terms of Service"
      updated="August 4, 2026"
      sections={[
        {
          title: 'Use of the App',
          body: [
            'You may use PupRoutine to log dog routine events, coordinate household care, keep pet vaccination and medical-history notes, and view shared timelines. You are responsible for the information you enter and for inviting only people who should have access to your household data.',
          ],
        },
        {
          title: 'Not Veterinary Advice',
          body: [
            'PupRoutine is a coordination and record-keeping tool. It does not provide veterinary, medical, legal, or emergency advice. Contact a qualified veterinarian for health concerns or urgent pet care decisions.',
          ],
        },
        {
          title: 'Accounts',
          body: [
            'You are responsible for keeping your sign-in credentials secure. You may request password reset or account deletion from inside the app.',
          ],
        },
        {
          title: 'Acceptable Use',
          body: [
            'Do not misuse PupRoutine, attempt to access another household without permission, interfere with service operation, upload harmful content, or use the app for unlawful activity.',
          ],
        },
        {
          title: 'Availability',
          body: [
            'We aim to keep PupRoutine reliable, but the service may be unavailable due to maintenance, third-party infrastructure, or network issues. Local app data may remain available when cloud sync is unreachable.',
          ],
        },
        {
          title: 'Subscriptions',
          body: ['Subscription features may be added later. Any paid plans will show pricing and renewal terms before purchase.'],
        },
        {
          title: 'Limitation of Liability',
          body: [
            'PupRoutine is provided as-is. To the maximum extent allowed by law, we are not liable for indirect damages, missed reminders, duplicate care actions, data loss, or service interruptions.',
          ],
        },
        {
          title: 'Contact',
          body: ['For support or terms questions, contact grvbhardwaj2497@gmail.com.'],
        },
      ]}
    />
  );
}

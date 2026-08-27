import { LegalPage } from '@/components/legal-page';

export default function PrivacyScreen() {
  return (
    <LegalPage
      eyebrow="PupRoutine"
      title="Privacy Policy"
      updated="August 4, 2026"
      sections={[
        {
          title: 'Overview',
          body: [
            'PupRoutine helps households track dog routines such as meals, walks, potty breaks, play, grooming, medicine, reminders, vaccination records, pet medical history, and shared timeline activity.',
          ],
        },
        {
          title: 'Information We Collect',
          body: [
            'We may collect account information such as email address, display name, and Firebase user ID.',
            'We may collect household information such as member records, dog profile names, shared routine events, vaccination records, vet visit history, medication notes, clinic names, and pet medical notes that you enter.',
            'Firebase and app hosting services may process basic technical information such as authentication state, service logs, and security events.',
          ],
        },
        {
          title: 'Information We Do Not Collect',
          body: [
            'PupRoutine does not intentionally collect payment card numbers, precise location, contacts, microphone recordings, camera data, or human medical records in the current app.',
            'PupRoutine does not provide veterinary diagnosis, treatment advice, legal advice, or emergency services.',
          ],
        },
        {
          title: 'How We Use Information',
          body: [
            'We use information to create and manage accounts, sync dog routine events across household members, show routine history, show vaccination and pet medical record history, provide account recovery and support, maintain security, debug issues, and improve reliability.',
          ],
        },
        {
          title: 'Sharing',
          body: [
            'Routine and pet record data is shared with members of the same PupRoutine household. We do not sell personal information. Firebase services operated by Google process data on our behalf for authentication, database, hosting, and app infrastructure.',
          ],
        },
        {
          title: 'Data Retention and Deletion',
          body: [
            'PupRoutine keeps account and household data while your account is active. You can request account deletion in the app or by using the account deletion instructions on this website. Some logs or backups may remain for a limited period as required for security, abuse prevention, or service reliability.',
          ],
        },
        {
          title: 'Security',
          body: [
            'PupRoutine uses Firebase Authentication and Firestore security rules to limit household data access to signed-in members. No internet-connected service can be guaranteed perfectly secure, but we design the app to minimize unnecessary data collection.',
          ],
        },
        {
          title: 'Children',
          body: ['PupRoutine is not intended for children under 13. Do not create an account if you are under 13.'],
        },
        {
          title: 'Contact',
          body: ['For privacy requests, account deletion support, or questions, contact grvbhardwaj2497@gmail.com.'],
        },
      ]}
    />
  );
}

import { LegalPage } from '@/components/legal-page';

export default function AccountDeletionScreen() {
  return (
    <LegalPage
      eyebrow="PupRoutine"
      title="Account Deletion"
      updated="August 4, 2026"
      sections={[
        {
          title: 'Delete Your Account In The App',
          body: [
            'Open PupRoutine, go to Settings, sign in, choose Delete Account, then confirm deletion. The app may ask you to sign in again if Firebase requires a recent login before deletion.',
          ],
        },
        {
          title: 'Request Deletion By Email',
          body: [
            'You can also request account deletion by contacting grvbhardwaj2497@gmail.com from the email address used for your PupRoutine account.',
          ],
        },
        {
          title: 'Data Deleted',
          body: [
            'Account deletion removes your sign-in account where supported by the app. You can also request removal of household routine records, dog profile records, vaccination records, vet visit history, medication notes, and pet medical notes connected to your account.',
          ],
        },
        {
          title: 'Data Retained',
          body: [
            'Some service logs, abuse-prevention records, or backups may remain for a limited period when required for security, legal compliance, or service reliability.',
          ],
        },
      ]}
    />
  );
}

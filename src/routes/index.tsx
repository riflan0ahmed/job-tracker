import { Title } from '@solidjs/meta';
import JobApplications from '../components/JobApplications';

export default function Home() {
  return (
    <main>
      <Title>Job Application Tracker</Title>
      <h1>Job Application Tracker</h1>
      <JobApplications />
    </main>
  );
}

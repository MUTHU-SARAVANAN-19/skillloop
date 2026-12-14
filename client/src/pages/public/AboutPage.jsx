import { Link } from 'react-router-dom';

const sections = [
  {
    title: 'Why SkillLoop exists',
    text: 'Many people have skills someone nearby needs, but finding each other is hard. SkillLoop gives a community one place to trade skills, ask for help and build projects together.',
  },
  {
    title: 'How credits work',
    text: '1 credit equals 1 minute of help. New members get 60 credits. When you ask for help, the credits are held; when you confirm the help was given, they go to your helper. If you cancel, they come back to you. Skill exchanges between two people cost no credits. Credits are community points with no cash value.',
  },
  {
    title: 'How matching works',
    text: 'SmartMatch uses simple, transparent rules, not AI. It compares the skills you want with the skills others offer (and the reverse), plus shared interests and availability. Every match shows its score and the reasons behind it.',
  },
  {
    title: 'Safety',
    text: 'Passwords are stored as secure hashes, never in plain text. Anyone can report a post, comment or user, and administrators review every report.',
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-slate-900">About SkillLoop</h1>
      <p className="mt-3 text-lg text-slate-600">
        A community platform for skill exchange, mutual help and collaborative projects.
      </p>
      <div className="mt-10 space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-xl font-semibold text-slate-900">{section.title}</h2>
            <p className="mt-2 text-slate-600">{section.text}</p>
          </section>
        ))}
      </div>
      <Link
        to="/register"
        className="mt-10 inline-block rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white hover:bg-indigo-700"
      >
        Join SkillLoop
      </Link>
    </div>
  );
}

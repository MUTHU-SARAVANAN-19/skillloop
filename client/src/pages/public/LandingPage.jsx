import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Coins,
  Compass,
  HandHelping,
  MessagesSquare,
  Repeat,
  Search,
  Target,
  UserPlus,
} from 'lucide-react';

const features = [
  {
    icon: Repeat,
    title: 'Skill Exchange',
    text: 'Teach what you know, learn what you need. Mutual swaps cost no credits.',
  },
  {
    icon: HandHelping,
    title: 'HelpLoop',
    text: 'Ask for help with a real task, or offer your time to someone who is stuck.',
  },
  {
    icon: Target,
    title: 'ChallengeConnect',
    text: 'Post a real-world problem, recruit a team with the right skills, track tasks.',
  },
  {
    icon: Compass,
    title: 'SmartMatch',
    text: 'See who fits you best, with a clear score and the reasons behind it.',
  },
  {
    icon: Coins,
    title: 'Community Credits',
    text: '1 credit = 1 minute of verified help. Earn by helping, spend when you need help.',
  },
  {
    icon: MessagesSquare,
    title: 'Community Hub',
    text: 'Share what you learned, ask questions and follow what the community is doing.',
  },
];

const steps = [
  {
    icon: UserPlus,
    title: 'Create your profile',
    text: 'List the skills you can teach and the ones you want to learn.',
  },
  {
    icon: Search,
    title: 'Find your match',
    text: 'SmartMatch suggests people and challenges that fit your skills.',
  },
  {
    icon: Repeat,
    title: 'Exchange and grow',
    text: 'Swap skills, help others for credits, or build a project as a team.',
  },
];

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-b from-indigo-50 to-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:py-24">
          <p className="mb-4 inline-block rounded-full bg-white px-3 py-1 text-sm font-medium text-indigo-700 shadow-sm">
            Share Skills. Exchange Help. Build Together.
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            The people who can help you are closer than you think
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            SkillLoop connects people who want to learn, people who can teach, and people with ideas
            that need a team, all in one community.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white hover:bg-indigo-700"
            >
              Join SkillLoop <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/about"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-3 font-medium text-slate-700 hover:bg-slate-50"
            >
              How it works
            </Link>
          </div>
        </div>
      </section>

      {/* Problem */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-8 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Help is scattered</h2>
            <p className="mt-3 text-slate-600">
              Students can't always pay for courses or mentors. People who need a hand don't know
              whom to ask. Good ideas stall because the right collaborators are hard to find. The
              help exists, but it is spread across chat groups, social media and separate apps, and
              nobody keeps track of who helped whom.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="font-medium text-slate-900">SkillLoop brings it into one place:</p>
            <ul className="mt-3 space-y-2 text-slate-600">
              <li>• A profile that says what you can teach and what you want to learn</li>
              <li>• Clear requests, offers and teams instead of lost messages</li>
              <li>• A credit ledger that records every verified contribution</li>
            </ul>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-2xl font-semibold text-slate-900 sm:text-3xl">
            How it works
          </h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, text }, index) => (
              <li key={title} className="rounded-xl border border-slate-200 p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium text-indigo-600">Step {index + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-2xl font-semibold text-slate-900 sm:text-3xl">
          Six ways to grow together
        </h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why join + call to action */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="rounded-2xl bg-indigo-600 px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-2xl font-semibold sm:text-3xl">Your skills are worth sharing</h2>
          <p className="mx-auto mt-3 max-w-2xl text-indigo-100">
            Free to join. Start with 60 credits, learn something new this week, and help someone
            else do the same.
          </p>
          <Link
            to="/register"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 font-medium text-indigo-700 hover:bg-indigo-50"
          >
            Create your free account <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}

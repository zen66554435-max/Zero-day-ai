import type { MetaFunction } from 'react-router';

export const meta: MetaFunction = () => [
  { title: 'Zero Day AI — مساعد الذكاء الاصطناعي' },
  { name: 'description', content: 'Zero Day AI — مساحة عربية لبناء الأفكار والمشاريع بمساعدة الذكاء الاصطناعي.' },
];

export default function Index() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-[#050a14]">
      <iframe title="Zero Day AI" src="/zero-day-ai.html" className="h-full w-full border-0" allow="clipboard-read; clipboard-write" />
    </main>
  );
}

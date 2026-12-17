import { Link } from 'react-router';
import { ArrowLeft, ExternalLink, GitBranch, Cloud, Server, Database, ShieldCheck, Workflow } from 'lucide-react';

const services = [
  { name: 'GitHub', description: 'المستودعات والفروع ورفع ملفات المشروع وإدارة الإصدارات.', detail: 'يوجد تكامل GitHub داخل إعدادات التطبيق.', href: 'https://github.com/settings/applications', icon: GitBranch },
  { name: 'Cloudflare', description: 'نشر التطبيقات على Workers وإدارة Pages وبيئات التشغيل.', detail: 'يتطلب إعداد OAuth أو API Token آمن على الخادم.', href: 'https://dash.cloudflare.com/profile/api-tokens', icon: Cloud },
  { name: 'Render', description: 'نشر خدمات الويب والخوادم وقواعد البيانات.', detail: 'يتطلب إعداد API Token آمن على الخادم.', href: 'https://dashboard.render.com/u/settings#api-keys', icon: Server },
  { name: 'Supabase', description: 'قواعد البيانات والمصادقة والتخزين وواجهات API.', detail: 'يوجد تكامل Supabase داخل إعدادات التطبيق.', href: 'https://supabase.com/dashboard/account/tokens', icon: Database },
];

export function meta() {
  return [{ title: 'ربط الخدمات — ZERO DAY AI' }, { name: 'description', content: 'إدارة خدمات GitHub وCloudflare وRender وSupabase في ZERO DAY AI.' }];
}

export default function ConnectionsRoute() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#050d18] text-slate-100 px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-400/10 text-sky-300"><Workflow size={22} /></div>
            <div><p className="text-xs font-bold tracking-[.22em] text-sky-400">ZERO DAY AI</p><h1 className="mt-1 text-2xl font-black sm:text-3xl">ربط الخدمات</h1></div>
          </div>
          <Link to="/" className="inline-flex items-center gap-2 rounded-xl border border-sky-400/20 bg-[#0b1a2b] px-4 py-2 text-sm text-slate-200 hover:border-sky-400/50"><ArrowLeft size={16} /> العودة للمحادثة</Link>
        </header>
        <section className="mb-6 rounded-2xl border border-sky-400/20 bg-gradient-to-l from-sky-500/10 to-[#0a1929] p-5">
          <div className="flex items-start gap-3"><ShieldCheck className="mt-1 shrink-0 text-sky-300" size={22} /><div><h2 className="font-bold">مركز اتصالات المشاريع</h2><p className="mt-1 text-sm leading-7 text-slate-400">اربط أدوات التطوير والنشر حتى يتمكن وكيل البناء من تجهيز مشروعك ونشره. لا تدخل مفاتيح الوصول في المحادثة أو في ملفات الواجهة؛ يجب حفظها كأسرار على الخادم.</p></div></div>
        </section>
        <div className="grid gap-4 sm:grid-cols-2">
          {services.map(({ name, description, detail, href, icon: Icon }) => (
            <article key={name} className="rounded-2xl border border-sky-400/15 bg-[#0a1727] p-5 shadow-[0_12px_40px_rgba(0,0,0,.18)]">
              <div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-300"><Icon size={24} /></div><div><h3 className="font-extrabold">{name}</h3><span className="mt-1 inline-flex items-center gap-1.5 text-xs text-amber-300"><span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> غير مربوط في هذه الجلسة</span></div></div>
              <p className="mt-4 min-h-12 text-sm leading-6 text-slate-300">{description}</p><p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p>
              <a href={href} target="_blank" rel="noreferrer" className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 py-3 text-sm font-bold text-sky-200 hover:bg-sky-500/20">فتح إعدادات {name} <ExternalLink size={15} /></a>
            </article>
          ))}
        </div>
        <section className="mt-6 rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm leading-7 text-slate-300"><b className="text-amber-200">تنبيه قبل تفعيل الربط التلقائي:</b><p className="mt-1 text-slate-400">هذه الصفحة تعرض مركز الخدمات وروابط إعداد الحسابات فقط. لم يتم تفعيل OAuth أو تخزين مفاتيح الحسابات أو تنفيذ النشر من هذه الصفحة بعد؛ يلزم إعداد أسرار OAuth وربطها بخادم Worker أولاً.</p></section>
      </div>
    </main>
  );
}

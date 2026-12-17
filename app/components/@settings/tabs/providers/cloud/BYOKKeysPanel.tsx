import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { API_KEYS_UPDATED_EVENT, getStoredApiKeys, saveStoredApiKeys, type ApiKeysUpdatedDetail } from '~/lib/api/apiKeys';
import { PROVIDER_LIST } from '~/utils/constants';
import type { ProviderInfo } from '~/types/model';

const providers = (PROVIDER_LIST as ProviderInfo[]).filter((provider) => provider.name !== 'Ollama' && provider.name !== 'LMStudio');

export function BYOKKeysPanel() {
  const [keys, setKeys] = useState<Record<string, string>>(() => getStoredApiKeys());
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [testing, setTesting] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => setKeys(getStoredApiKeys());
    window.addEventListener('storage', refresh);
    const onUpdated = (event: Event) => {
      const detail = (event as CustomEvent<ApiKeysUpdatedDetail>).detail;
      setKeys(detail.apiKeys);
    };
    window.addEventListener(API_KEYS_UPDATED_EVENT, onUpdated);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener(API_KEYS_UPDATED_EVENT, onUpdated);
    };
  }, []);

  const orderedProviders = useMemo(
    () => [...providers].sort((a, b) => {
      const priority = (name: string) => name === 'Google' ? 0 : name === 'OpenRouter' ? 1 : 2;
      return priority(a.name) - priority(b.name) || a.name.localeCompare(b.name);
    }),
    [],
  );

  const save = (providerName: string) => {
    const value = (drafts[providerName] ?? keys[providerName] ?? '').trim();
    const next = { ...keys };
    if (value) next[providerName] = value;
    else delete next[providerName];
    saveStoredApiKeys(next, providerName);
    setKeys(next);
    setDrafts((current) => ({ ...current, [providerName]: '' }));
    toast.success(value ? 'تم حفظ المفتاح محليًا وتفعيله.' : 'تم حذف المفتاح.');
  };

  const test = async (provider: ProviderInfo) => {
    const key = keys[provider.name];
    if (!key) {
      toast.error('أضف مفتاح API أولًا ثم احفظه.');
      return;
    }
    const model = provider.staticModels?.[0]?.name;
    if (!model) {
      toast.error('لا يتوفر نموذج افتراضي لاختبار هذا المزوّد.');
      return;
    }
    setTesting(provider.name);
    try {
      const response = await fetch('/api/llmcall', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-zero-day-api-keys': JSON.stringify({ ...keys, [provider.name]: key }),
        },
        body: JSON.stringify({
          system: 'You are testing an API connection. Reply with the single word OK.',
          message: 'Reply with OK.',
          model,
          provider: { name: provider.name },
          streamOutput: true,
        }),
      });
      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `HTTP ${response.status}`);
      }
      const result = await response.text();
      if (!result.trim()) throw new Error('وصل رد فارغ من المزوّد.');
      toast.success(`اتصال ${provider.name} يعمل بنجاح.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message.slice(0, 220) : 'تعذّر اختبار المفتاح.');
    } finally {
      setTesting(null);
    }
  };

  return (
    <section dir="rtl" className="mb-8 rounded-2xl border border-[#1d5b8a] bg-[linear-gradient(145deg,rgba(8,35,61,.96),rgba(5,19,34,.98))] p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-white">مفاتيح API الخاصة بك <span className="text-[#55c7ff]">(BYOK)</span></h3>
          <p className="mt-1 max-w-2xl text-xs leading-6 text-[#a8c6df]">تُحفظ المفاتيح في localStorage على هذا المتصفح فقط. تُرسل للمزوّد عبر طلبك عند استخدام النموذج، ولا تُحفظ في قاعدة بيانات المنصة.</p>
        </div>
        <span className="rounded-full border border-[#287bb2] bg-[#087bd51c] px-3 py-1 text-[11px] font-bold text-[#73d3ff]">{Object.keys(keys).length} مفاتيح محفوظة</span>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {orderedProviders.map((provider) => {
          const hasKey = Boolean(keys[provider.name]);
          return (
            <div key={provider.name} className="min-w-0 rounded-xl border border-[#245174] bg-[#071a2c] p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#e6f5ff]">{provider.name}</span>
                <span className={hasKey ? 'text-[11px] text-[#6ee7c1]' : 'text-[11px] text-[#91a9bd]'}>{hasKey ? 'مضاف' : 'غير مضاف'}</span>
              </div>
              <input
                type="password"
                dir="ltr"
                autoComplete="off"
                spellCheck={false}
                value={drafts[provider.name] ?? ''}
                onChange={(event) => setDrafts((current) => ({ ...current, [provider.name]: event.target.value }))}
                placeholder={hasKey ? 'أدخل مفتاحًا جديدًا للاستبدال' : 'ألصق مفتاح API هنا'}
                className="w-full min-w-0 rounded-lg border border-[#244c6b] bg-[#04111f] px-3 py-2.5 text-left text-sm text-white outline-none placeholder:text-[#607b91] focus:border-[#168cff] focus:ring-2 focus:ring-[#168cff22]"
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => save(provider.name)} className="rounded-lg bg-[#087fe5] px-3 py-2 text-xs font-bold text-white hover:bg-[#1597ff]">حفظ وتفعيل</button>
                <button type="button" disabled={!hasKey || testing === provider.name} onClick={() => void test(provider)} className="rounded-lg border border-[#28618a] px-3 py-2 text-xs font-bold text-[#a9ddff] hover:bg-[#12314c] disabled:opacity-40">{testing === provider.name ? 'جارٍ الاختبار…' : 'اختبار الاتصال'}</button>
                {hasKey && <button type="button" onClick={() => { const next = { ...keys }; delete next[provider.name]; saveStoredApiKeys(next, provider.name); setKeys(next); }} className="rounded-lg border border-[#69445a] px-3 py-2 text-xs font-bold text-[#ffb9ca] hover:bg-[#3a2032]">حذف</button>}
                {provider.getApiKeyLink && <a href={provider.getApiKeyLink} target="_blank" rel="noreferrer" className="mr-auto text-xs text-[#62c8ff] underline underline-offset-4">الحصول على مفتاح</a>}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-[11px] leading-5 text-[#7898b2]">تنبيه أمني: التخزين المحلي لا يحمي المفتاح من إضافات المتصفح أو الشيفرات الخبيثة التي تعمل داخل الصفحة. استخدم جهازًا موثوقًا ولا تشارك مفاتيحك.</p>
    </section>
  );
}

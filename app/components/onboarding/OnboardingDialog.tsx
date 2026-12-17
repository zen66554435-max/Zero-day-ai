import Cookies from 'js-cookie';
import { useEffect, useState } from 'react';
import { Dialog, DialogDescription, DialogRoot, DialogTitle } from '~/components/ui/Dialog';
import { API_KEYS_UPDATED_EVENT, type ApiKeysUpdatedDetail } from '~/lib/api/apiKeys';
import { setSecureCookie } from '~/lib/api/secure-cookies';
import type { MCPConfig } from '~/lib/services/mcpService';
import { useMCPStore } from '~/lib/stores/mcp';
import { DEFAULT_AVATARS, DEFAULT_AVATAR, updateProfile } from '~/lib/stores/profile';
import { providersStore, updateProviderSettings } from '~/lib/stores/settings';
import { setTheme, themeStore } from '~/lib/stores/theme';
import { THEMES, type Theme } from '~/types/theme';
import { PROVIDER_LIST } from '~/utils/constants';

const EMPTY_MCP_CONFIG = { mcpServers: {} };

const SETUP_STEPS = [
  { title: 'مرحباً بك في ZERO DAY', description: 'لنجهّز مساحة عملك. اختر اسم العرض والصورة التي ستظهر في حسابك.' },
  { title: 'اربط محرك الذكاء الاصطناعي', description: 'اختر مزوّد الذكاء الاصطناعي وأضف مفتاح API. يمكنك تخطي هذه الخطوة والربط لاحقاً من الإعدادات.' },
  { title: 'الاتصالات والأدوات', description: 'أضف إعدادات خوادم MCP بصيغة JSON، أو تجاوز الخطوة وأكمل إعدادها لاحقاً.' },
  { title: 'هوية مساحة العمل', description: 'اضبط المظهر النهائي لمساحة ZERO DAY. يمكنك تغيير هذه الخيارات في أي وقت.' },
];

export default function OnboardingDialog({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<string>(DEFAULT_AVATAR);
  const [providerName, setProviderName] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [mcpText, setMcpText] = useState(JSON.stringify(EMPTY_MCP_CONFIG, null, 2));
  const [selectedTheme, setSelectedTheme] = useState<Theme>(() => themeStore.get());

  const [interfaceOptions, setInterfaceOptions] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bolt_interface_options') || '{}');
      return {
        accentIntensity: typeof saved.accentIntensity === 'number' ? saved.accentIntensity : 72,
        cornerRadius: ['sharp', 'soft', 'round'].includes(saved.cornerRadius) ? saved.cornerRadius : 'soft',
        compactMode: Boolean(saved.compactMode),
        animatedTransitions: saved.animatedTransitions !== false,
      };
    } catch {
      return { accentIntensity: 72, cornerRadius: 'soft', compactMode: false, animatedTransitions: true };
    }
  });

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const initializeMcp = useMCPStore((store) => store.initialize);
  const updateMcpSettings = useMCPStore((store) => store.updateSettings);
  const mcpInitialized = useMCPStore((store) => store.isInitialized);

  useEffect(() => {
    if (!mcpInitialized) void initializeMcp();
  }, [mcpInitialized, initializeMcp]);

  const saveApiKey = () => {
    const current = Cookies.get('apiKeys');
    let keys: Record<string, string> = {};
    try { keys = current ? (JSON.parse(current) as Record<string, string>) : {}; } catch { keys = {}; }

    if (providerName && apiKey.trim()) {
      const apiKeys = { ...keys, [providerName]: apiKey.trim() };
      setSecureCookie('apiKeys', JSON.stringify(apiKeys), { expires: 365 });
      window.dispatchEvent(new CustomEvent<ApiKeysUpdatedDetail>(API_KEYS_UPDATED_EVENT, { detail: { apiKeys, providerName } }));
    }

    const currentProviders = providersStore.get();
    Object.keys(currentProviders).forEach((provider) => {
      updateProviderSettings(provider, { enabled: provider === providerName && Boolean(apiKey.trim()) });
    });
    const providerSettings = providersStore.get();
    Cookies.set('providers', JSON.stringify(
      Object.fromEntries(Object.entries(providerSettings).map(([provider, value]) => [provider, value.settings])),
    ));
  };

  const next = async () => {
    setError('');
    if (step === 0) updateProfile({ ...(name.trim() ? { username: name.trim() } : {}), avatar });

    if (step === 1) saveApiKey();

    if (step === 2) {
      try {
        const config = JSON.parse(mcpText) as MCPConfig;
        if (!config || typeof config.mcpServers !== 'object' || config.mcpServers === null) {
          throw new Error('يجب أن يحتوي الإعداد على كائن mcpServers صالح.');
        }
        setSaving(true);
        const currentSettings = useMCPStore.getState().settings;
        await updateMcpSettings({ ...currentSettings, mcpConfig: config });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر حفظ الإعدادات.');
        setSaving(false);
        return;
      }
      setSaving(false);
    }

    if (step === 3) {
      setTheme(selectedTheme);
      localStorage.setItem('bolt_interface_options', JSON.stringify(interfaceOptions));
      const root = document.documentElement;
      root.dataset.accentIntensity = String(interfaceOptions.accentIntensity);
      root.style.setProperty('--interface-accent-strength', `${interfaceOptions.accentIntensity}%`);
      root.dataset.cornerRadius = interfaceOptions.cornerRadius;
      root.dataset.compactMode = String(interfaceOptions.compactMode);
      root.dataset.animatedTransitions = String(interfaceOptions.animatedTransitions);
    }

    if (step >= 3) onComplete();
    else setStep((current) => current + 1);
  };

  return (
    <DialogRoot open>
      <Dialog
        backdropClassName="!bg-[#020812]/90 !backdrop-blur-xl bg-[radial-gradient(ellipse_at_top,_rgba(0,140,255,0.20),_transparent_58%)]"
        className="zd-onboarding w-[min(620px,calc(100vw-1.25rem))] max-h-[92dvh] overflow-y-auto !rounded-[26px] !border !border-[#168cff55] !bg-[#071321] p-5 sm:p-7 !text-[#eef7ff] shadow-[0_0_70px_rgba(0,140,255,0.16)]"
        showCloseButton={false}
      >
        <div dir="rtl" className="text-right">
          <div className="mb-6 flex items-center justify-between gap-3 border-b border-[#173654] pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#168cff88] bg-[#008cff20] text-xl font-black text-[#42baff] shadow-[0_0_24px_rgba(0,140,255,0.2)]">ZD</div>
              <div>
                <div className="text-lg font-black tracking-[0.12em] text-white">ZERO DAY</div>
                <div className="text-[10px] font-semibold tracking-[0.28em] text-[#39b6ff]">AI WORKSPACE</div>
              </div>
            </div>
            <div className="rounded-full border border-[#168cff55] bg-[#008cff12] px-3 py-1.5 text-[11px] font-bold text-[#61c5ff]">تهيئة أولية</div>
          </div>

          <div className="mb-6">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-bold text-[#65c7ff]">الخطوة {step + 1} من {SETUP_STEPS.length}</span>
              <span className="text-[#7895ad]">إعداد مساحة العمل</span>
            </div>
            <div className="flex gap-2" aria-label={`الخطوة ${step + 1} من 4`}>
              {SETUP_STEPS.map((item, index) => (
                <span key={item.title} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${index <= step ? 'bg-[#078dff] shadow-[0_0_12px_#078dff]' : 'bg-[#1a3045]'}`} />
              ))}
            </div>
            <DialogTitle className="mt-6 text-2xl font-black leading-tight text-white sm:text-3xl">{SETUP_STEPS[step].title}</DialogTitle>
            <DialogDescription className="mt-2 text-sm leading-7 !text-[#9bb4ca]">{SETUP_STEPS[step].description}</DialogDescription>
          </div>

          {step === 0 && (
            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-bold text-[#d9edff]" htmlFor="onboarding-name">اسم العرض <span className="font-normal text-[#7895ad]">(اختياري)</span></label>
                <input id="onboarding-name" autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="اكتب الاسم الذي سيظهر لك" className="w-full rounded-xl border border-[#1b4567] bg-[#030d18] px-4 py-3 text-sm text-white outline-none placeholder:text-[#55718a] focus:border-[#078dff] focus:ring-2 focus:ring-[#078dff25]" />
              </div>
              <div>
                <span className="mb-3 block text-sm font-bold text-[#d9edff]">اختر صورتك</span>
                <div className="flex flex-wrap items-center gap-3">
                  {DEFAULT_AVATARS.map((preset) => (
                    <button key={preset.id} type="button" aria-label={`اختيار صورة ${preset.name}`} aria-pressed={avatar === preset.src} onClick={() => setAvatar(preset.src)} className={`h-14 w-14 overflow-hidden rounded-2xl border-2 transition ${avatar === preset.src ? 'border-[#20a6ff] ring-2 ring-[#078dff55] shadow-[0_0_18px_#078dff55]' : 'border-[#24435d] opacity-75'}`}>
                      <img src={preset.src} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                  <label className="flex h-14 cursor-pointer items-center rounded-xl border border-dashed border-[#28618a] bg-[#0b2032] px-4 text-xs font-bold text-[#65c7ff] hover:bg-[#10304b]">
                    <input type="file" accept="image/*" className="sr-only" onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (!file.type.startsWith('image/')) { setError('اختر ملف صورة صالحاً.'); return; }
                      if (file.size > 2 * 1024 * 1024) { setError('يجب ألا يتجاوز حجم الصورة 2 ميجابايت.'); return; }
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') { setAvatar(reader.result); setError(''); }
                        else setError('تعذرت قراءة الصورة.');
                      };
                      reader.onerror = () => setError('تعذرت قراءة الصورة.');
                      reader.readAsDataURL(file);
                      event.target.value = '';
                    }} />
                    + رفع صورة
                  </label>
                  {avatar.startsWith('data:image/') && <img src={avatar} alt="معاينة الصورة" className="h-14 w-14 rounded-2xl border border-[#28618a] object-cover" />}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#16466b] bg-[#0a1d2e] p-4">
                <div className="mb-1 text-sm font-bold text-[#6bcaff]">اتصال آمن بمزوّدك</div>
                <p className="text-xs leading-6 text-[#8faec6]">مفتاحك يُستخدم للاتصال بالمزوّد الذي تختاره. لا تشارك المفتاح مع أي شخص.</p>
              </div>
              <label className="block text-sm font-bold text-[#d9edff]" htmlFor="onboarding-provider">مزود الذكاء الاصطناعي</label>
              <select id="onboarding-provider" value={providerName} onChange={(event) => setProviderName(event.target.value)} className="w-full rounded-xl border border-[#1b4567] bg-[#030d18] px-4 py-3 text-sm text-white outline-none focus:border-[#078dff]">
                <option value="">سأربطه لاحقاً</option>
                {PROVIDER_LIST.map((provider) => <option key={provider.name} value={provider.name}>{provider.name}</option>)}
              </select>
              <label className="block text-sm font-bold text-[#d9edff]" htmlFor="onboarding-api-key">مفتاح API</label>
              <input id="onboarding-api-key" type="password" autoComplete="new-password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="الصق المفتاح هنا (اختياري)" className="w-full rounded-xl border border-[#1b4567] bg-[#030d18] px-4 py-3 text-sm text-white outline-none placeholder:text-[#55718a] focus:border-[#078dff] focus:ring-2 focus:ring-[#078dff25]" />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <label className="block text-sm font-bold text-[#d9edff]" htmlFor="onboarding-mcp">إعدادات خوادم MCP بصيغة JSON</label>
              <textarea id="onboarding-mcp" dir="ltr" spellCheck={false} value={mcpText} onChange={(event) => setMcpText(event.target.value)} rows={9} className="w-full resize-y rounded-xl border border-[#1b4567] bg-[#030d18] px-4 py-3 font-mono text-xs text-[#a9dcff] outline-none focus:border-[#078dff]" />
              <p className="text-xs leading-6 text-[#7895ad]">اترك الإعداد الافتراضي إذا لم تكن تستخدم خوادم MCP حالياً.</p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-bold text-[#d9edff]" htmlFor="onboarding-theme">سمة الواجهة</label>
                <select id="onboarding-theme" value={selectedTheme} onChange={(event) => setSelectedTheme(event.target.value as Theme)} className="w-full rounded-xl border border-[#1b4567] bg-[#030d18] px-4 py-3 text-sm text-white">
                  {(['dark', 'light'] as const).map((mode) => <optgroup key={mode} label={mode === 'dark' ? 'داكن' : 'فاتح'}>{THEMES.filter((theme) => theme.mode === mode).map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}</optgroup>)}
                </select>
              </div>
              <div className="rounded-2xl border border-[#16466b] bg-[#0a1d2e] p-4">
                <label className="flex items-center justify-between gap-3 text-sm font-bold text-[#d9edff]">
                  <span>قوة اللون الأزرق <span className="text-[#65c7ff]">({interfaceOptions.accentIntensity}%)</span></span>
                  <input aria-label="قوة اللون" type="range" min="0" max="100" value={interfaceOptions.accentIntensity} onChange={(event) => setInterfaceOptions({ ...interfaceOptions, accentIntensity: Number(event.target.value) })} className="w-1/2 accent-[#078dff]" />
                </label>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#16466b] bg-[#0a1d2e] p-4">
                <span className="text-sm font-bold text-[#d9edff]">استدارة الحواف</span>
                <div className="flex gap-1" role="group" aria-label="استدارة الحواف">
                  {(['sharp', 'soft', 'round'] as const).map((radius, index) => <button key={radius} type="button" aria-pressed={interfaceOptions.cornerRadius === radius} onClick={() => setInterfaceOptions({ ...interfaceOptions, cornerRadius: radius })} className={`rounded-lg px-3 py-2 text-xs font-bold ${interfaceOptions.cornerRadius === radius ? 'bg-[#078dff] text-white' : 'bg-[#17334b] text-[#a8c6dd]'}`}>{['حادة', 'ناعمة', 'دائرية'][index]}</button>)}
                </div>
              </div>
              {([
                ['compactMode', 'الوضع المضغوط', 'مسافات أقل وعرض أكثر للمحتوى'],
                ['animatedTransitions', 'الحركات الانتقالية', 'تأثيرات ناعمة أثناء التنقل'],
              ] as const).map(([key, label, description]) => (
                <label key={key} className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#16466b] bg-[#0a1d2e] p-4">
                  <span><span className="block text-sm font-bold text-[#d9edff]">{label}</span><span className="text-xs text-[#7895ad]">{description}</span></span>
                  <input type="checkbox" checked={interfaceOptions[key]} onChange={(event) => setInterfaceOptions({ ...interfaceOptions, [key]: event.target.checked })} className="h-4 w-4 accent-[#078dff]" />
                </label>
              ))}
            </div>
          )}

          {error && <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

          <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#173654] pt-5">
            <span className="text-[10px] font-semibold tracking-[0.16em] text-[#54738d]">ZERO DAY · BUILD WITHOUT LIMITS</span>
            <div className="flex gap-2">
              {step > 0 && <button type="button" onClick={() => { setError(''); setStep((current) => current - 1); }} className="rounded-xl border border-[#28506e] bg-[#10253a] px-4 py-3 text-sm font-bold text-[#c5def2] transition hover:bg-[#173650]">رجوع</button>}
              <button type="button" disabled={saving} onClick={() => void next()} className="rounded-xl border border-[#42baff] bg-gradient-to-l from-[#006bd6] to-[#079cff] px-5 py-3 text-sm font-black text-white shadow-[0_0_22px_rgba(0,140,255,0.28)] transition hover:brightness-110 disabled:opacity-60">
                {saving ? 'جارٍ الحفظ…' : step === 3 ? 'ابدأ استخدام ZERO DAY' : 'متابعة ←'}
              </button>
            </div>
          </div>
        </div>
      </Dialog>
    </DialogRoot>
  );
}

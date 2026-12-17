import { useStore } from '@nanostores/react';
import { lazy, Suspense } from 'react';
import { ClientOnly } from 'remix-utils/client-only';
import { transcriptModule } from '~/components/chat/load-transcript';
import { ChatDescription } from '~/lib/persistence/ChatDescription.client';
import { chatStore } from '~/lib/stores/chat';
import { classNames } from '~/utils/classNames';

const HeaderActionButtons = lazy(() =>
  import('./HeaderActionButtons.client').then((module) => ({ default: module.HeaderActionButtons })),
);

export function Header() {
  const chat = useStore(chatStore);
  const { component: Transcript, failed: transcriptFailed } = useStore(transcriptModule);

  return (
    <header
      className={classNames('flex items-center px-4 border-b h-[var(--header-height)]', {
        'border-transparent': !chat.started,
        'border-bolt-elements-borderColor': chat.started,
      })}
    >
      <div className="flex items-center gap-2 z-logo text-bolt-elements-textPrimary cursor-pointer">
        <div className="i-ph:sidebar-simple-duotone text-xl" />
        <a href="/" className="text-2xl font-semibold text-accent flex items-center">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#008CFF]/50 bg-[#008CFF]/10 shadow-[0_0_22px_rgba(0,140,255,0.2)]">
            <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
              <path d="M6 7h20L11 25h15" stroke="#27C8FF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M22 7h4v4" stroke="#008CFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[15px] font-black tracking-[0.08em] text-bolt-elements-textPrimary">Zero Day AI</span>
            <span className="mt-1 text-[9px] font-bold tracking-[0.28em] text-[#21BFFF]">AI BUILDER</span>
          </span>
        </a>
      </div>
      <a href="/connections" className="mr-auto ml-3 inline-flex items-center gap-2 rounded-xl border border-[#008CFF]/30 bg-[#008CFF]/10 px-3 py-2 text-xs font-bold text-[#55caff] hover:bg-[#008CFF]/20" aria-label="ربط الخدمات">
        <span className="i-ph:plugs-connected text-base" />
        <span className="hidden sm:inline">ربط الخدمات</span>
      </a>
      {chat.started && ( // Display ChatDescription and HeaderActionButtons only when the chat has started.
        <>
          <span className="flex-1 px-4 truncate text-center text-bolt-elements-textPrimary">
            <ClientOnly>{() => <ChatDescription />}</ClientOnly>
          </span>
          {(Transcript || transcriptFailed) && (
            <ClientOnly>
              {() => (
                <Suspense fallback={null}>
                  <HeaderActionButtons chatStarted={chat.started} />
                </Suspense>
              )}
            </ClientOnly>
          )}
        </>
      )}
    </header>
  );
}

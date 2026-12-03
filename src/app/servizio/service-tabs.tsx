"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";

type Tab = { id: string; label: string; href: string };

export function ServiceTabs({ tabs, active, children }: { tabs: Tab[]; active?: string; children: ReactNode }) {
  const router = useRouter();
  const [target, setTarget] = useState<Tab>();
  const [pending, startTransition] = useTransition();
  const loading = pending ? target : undefined;
  const navigation = useRef<HTMLElement>(null);

  useEffect(() => {
    const tabs = navigation.current;
    const selected = tabs?.querySelector('[aria-current="page"]');
    if (!tabs || !selected) return;
    const bounds = tabs.getBoundingClientRect();
    const current = selected.getBoundingClientRect();
    if (current.left < bounds.left) tabs.scrollLeft += current.left - bounds.left;
    else if (current.right > bounds.right) tabs.scrollLeft += current.right - bounds.right;
  }, [active, loading]);

  return <>
    {tabs.length > 0 && <nav ref={navigation} className="tabs service-tabs min-w-0" aria-label="Moduli operativi">
      {tabs.map(tab => <Link key={tab.id} href={tab.href} prefetch={false}
        aria-current={!loading && tab.id === active ? "page" : undefined}
        onNavigate={event => {
          event.preventDefault();
          if (loading?.id === tab.id) return;
          setTarget(tab);
          startTransition(() => router.push(tab.href));
        }}>{tab.label}</Link>)}
    </nav>}
    <p role="status" className={loading ? "note" : "sr-only"}>
      {loading && `Caricamento di ${loading.label}…`}
    </p>
    <div aria-busy={Boolean(loading)} className={loading ? "hidden" : "grid min-w-0 gap-3"}>
      {children}
    </div>
  </>;
}

"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FEATURE_GUIDES,
  GUIDE_VERSION,
  guideForPath,
} from "@/config/featureGuides";
type Pref = { enabled: boolean; seenVersion: number };
const Context = createContext<{
  pref: Pref | null;
  error: string;
  saving: boolean;
  save: (p: Pref) => Promise<void>;
}>({ pref: null, error: "", saving: false, save: async () => {} });
export function GuideProvider({ children }: { children: React.ReactNode }) {
  const [pref, setPref] = useState<Pref | null>(null),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    fetch("/api/guide-preferences", { signal: c.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((j) => setPref(j.data))
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(
            "안내 설정을 불러오지 못했습니다. 도움말은 직접 열 수 있습니다.",
          );
      });
    return () => c.abort();
  }, []);
  async function save(p: Pref) {
    const previous = pref;
    setPref(p);
    setSaving(true);
    setError("");
    try {
      const r = await fetch("/api/guide-preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(p),
      });
      if (!r.ok) throw Error();
      setPref((await r.json()).data);
    } catch {
      setPref(previous);
      setError("안내 설정을 저장하지 못했습니다. 다시 시도해주세요.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <Context.Provider value={{ pref, error, saving, save }}>
      {children}
    </Context.Provider>
  );
}
export function GuideDock() {
  const path = usePathname() || "/dashboard",
    guide = guideForPath(path),
    { pref, error, saving, save } = useContext(Context),
    dialog = useRef<HTMLDialogElement>(null);
  return (
    <div className="learning-guide no-print">
      <div className="learning-guide-bar">
        <span>{guide.title}</span>
        <div>
          <Link href="/guide">도움말 모음</Link>
          <button onClick={() => dialog.current?.showModal()}>도움말</button>
        </div>
      </div>
      {error && (
        <p role="status" className="learning-notice">
          {error}
        </p>
      )}
      {pref?.enabled && pref.seenVersion < GUIDE_VERSION && (
        <section className="learning-welcome" aria-label="첫 진입 안내">
          <div>
            <p className="portal-eyebrow">보스턴S영어 · 새로워진 수업 흐름</p>
            <h2>준비부터 다음 지도까지, 한 흐름으로</h2>
            <p>
              학생 학습 보기 · 영작 카드 · 조건 확인 훈련을 둘러보세요. 각
              화면의 도움말에서 사용 순서를 확인할 수 있어요.
            </p>
          </div>
          <div className="learning-actions">
            <Link
              className="learning-primary"
              href="/preview"
              onClick={() => void save({ ...pref, seenVersion: GUIDE_VERSION })}
            >
              시범 수업 체험
            </Link>
            <button
              disabled={saving}
              onClick={() => void save({ ...pref, seenVersion: GUIDE_VERSION })}
            >
              안내 건너뛰기
            </button>
          </div>
        </section>
      )}
      {pref?.enabled && pref.seenVersion >= GUIDE_VERSION && (
        <p className="learning-inline-help">
          {guide.purpose}{" "}
          <button onClick={() => dialog.current?.showModal()}>
            사용 순서 보기
          </button>
        </p>
      )}
      <dialog ref={dialog} className="learning-help-dialog">
        <button
          className="learning-dialog-close"
          aria-label="도움말 닫기"
          onClick={() => dialog.current?.close()}
        >
          닫기 ×
        </button>
        <p className="portal-eyebrow">화면 도움말</p>
        <h2>{guide.title}</h2>
        <p>{guide.purpose}</p>
        <ol>
          {guide.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="learning-notice">{guide.example}</p>
        <div className="learning-actions">
          {guide.next.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => dialog.current?.close()}
            >
              {n.label} →
            </Link>
          ))}
        </div>
      </dialog>
    </div>
  );
}
export function GuidePreferences() {
  const { pref, error, saving, save } = useContext(Context);
  return (
    <section className="learning-panel">
      <h2>자동 기능 안내</h2>
      <p>
        {process.env.NEXT_PUBLIC_BOSTONS_PREVIEW_ONLY === "1"
          ? "검토용 주소에서는 이 브라우저의 안내 설정만 보관합니다. 실제 교사 계정 설정과 분리됩니다."
          : "이 교사 계정의 안내 설정입니다. 다른 기기에서도 로그인 후 같은 설정을 사용합니다."}
      </p>
      <label className="learning-check">
        <input
          type="checkbox"
          checked={pref?.enabled ?? false}
          disabled={!pref || saving}
          onChange={(e) =>
            pref && void save({ ...pref, enabled: e.target.checked })
          }
        />
        자동 안내와 화면 설명 표시
      </label>
      <p>꺼도 각 화면의 도움말 버튼과 도움말 모음은 직접 열 수 있습니다.</p>
      {error && <p role="alert">{error}</p>}
      <div className="learning-actions">
        <button
          disabled={!pref || saving}
          onClick={() =>
            pref && void save({ ...pref, enabled: true, seenVersion: 0 })
          }
        >
          첫 안내 다시 보기
        </button>
        <Link href="/guide">도움말 모음</Link>
      </div>
    </section>
  );
}
export function GuideLibrary() {
  return (
    <div className="learning-guide-grid">
      {FEATURE_GUIDES.map((g) => (
        <article className="learning-panel" key={g.id}>
          <h2>{g.title}</h2>
          <p>{g.purpose}</p>
          <ol>
            {g.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <Link className="learning-link" href={g.href}>
            이 기능 열기 →
          </Link>
        </article>
      ))}
    </div>
  );
}

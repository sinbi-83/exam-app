import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabaseServer";
import { cookies } from "next/headers";
import { isIsolatedPreview } from "@/lib/previewIsolation";
export async function GET() {
  if (isIsolatedPreview()) {
    let pref;
    try {
      pref = JSON.parse(
        (await cookies()).get("bostons-preview-guide")?.value || "{}",
      );
    } catch {
      pref = {};
    }
    if(!pref || typeof pref !== 'object' || Array.isArray(pref))pref={};
    return NextResponse.json({
      data: {
        enabled: pref.enabled !== false,
        seenVersion: Number.isInteger(pref.seenVersion) ? pref.seenVersion : 0,
      },
    });
  }
  const db = await createClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user)
    return NextResponse.json(
      { error: "로그인이 필요합니다." },
      { status: 401 },
    );
  const pref = user.user_metadata?.bostons_guide;
  return NextResponse.json({
    data: {
      enabled: pref?.enabled !== false,
      seenVersion: Number.isInteger(pref?.seenVersion) ? pref.seenVersion : 0,
    },
  });
}
export async function PUT(request: NextRequest) {
  if (isIsolatedPreview()) {
    let p;
    try {
      p = await request.json();
    } catch {
      return NextResponse.json(
        { error: "설정을 확인해주세요." },
        { status: 400 },
      );
    }
    if (
      !p || typeof p !== 'object' || Array.isArray(p) || typeof p.enabled !== "boolean" ||
      !Number.isInteger(p.seenVersion) ||
      p.seenVersion < 0 ||
      p.seenVersion > 1000
    )
      return NextResponse.json(
        { error: "설정을 확인해주세요." },
        { status: 400 },
      );
    const r = NextResponse.json({
      data: { enabled: p.enabled, seenVersion: p.seenVersion },
    });
    r.cookies.set(
      "bostons-preview-guide",
      JSON.stringify({ enabled: p.enabled, seenVersion: p.seenVersion }),
      { httpOnly: true, sameSite: "lax", maxAge: 31536000, path: "/" },
    );
    return r;
  }
  const db = await createClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user)
    return NextResponse.json(
      { error: "로그인이 필요합니다." },
      { status: 401 },
    );
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "설정을 읽을 수 없습니다." },
      { status: 400 },
    );
  }
  if (
    !body || typeof body !== 'object' || Array.isArray(body) || typeof body.enabled !== "boolean" ||
    !Number.isInteger(body.seenVersion) ||
    body.seenVersion < 0 ||
    body.seenVersion > 1000
  )
    return NextResponse.json(
      { error: "설정 값이 올바르지 않습니다." },
      { status: 400 },
    );
  // User-controlled display preferences only. Never use this metadata for authorization.
  const { error: saveError } = await db.auth.updateUser({
    data: {
      bostons_guide: { enabled: body.enabled, seenVersion: body.seenVersion },
    },
  });
  if (saveError)
    return NextResponse.json(
      { error: "안내 설정을 저장하지 못했습니다. 다시 시도해주세요." },
      { status: 500 },
    );
  return NextResponse.json({
    data: { enabled: body.enabled, seenVersion: body.seenVersion },
  });
}

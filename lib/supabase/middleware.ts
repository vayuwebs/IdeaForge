import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const legacy: Record<string, string> = {
    tasks: "Tasks",
    teams: "People",
    staff: "People",
    notes: "Topics",
    finance: "Expenses",
    calendar: "Calendar",
    email: "Priority inbox",
  };
  if (
    /^\/(dashboard|management|billing|ideas|evaluate|admin)(\/|$)/.test(path)
  ) {
    const destination = new URL("/workspace", request.url);
    const view = legacy[path.split("/")[2]];
    if (view) destination.searchParams.set("view", view);
    return NextResponse.redirect(destination, 303);
  }
  if (!["/workspace", "/login", "/api/hub", "/api/preferences"].includes(path))
    return NextResponse.next();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key)
    return path === "/workspace"
      ? NextResponse.redirect(new URL("/login", request.url))
      : NextResponse.next();

  let response = NextResponse.next({ request });
  const db = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        for (const { name, value } of values) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of values)
          response.cookies.set(name, value, options);
      },
    },
  });
  const {
    data: { user },
  } = await db.auth.getUser();
  const redirectTo =
    !user && path === "/workspace"
      ? "/login"
      : user && path === "/login"
        ? "/workspace"
        : null;
  if (redirectTo) {
    const redirect = NextResponse.redirect(new URL(redirectTo, request.url));
    for (const cookie of response.cookies.getAll())
      redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

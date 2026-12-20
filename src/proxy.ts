import { NextResponse, type NextRequest } from 'next/server';
import { auth } from '@/auth';
import { needsLogin } from '@/lib/publicPaths';
import { APP_MODE_COOKIE } from '@/lib/appMode';
import { allowedMutationOrigin } from '@/lib/requestSecurity';
import { withoutSessionRenewal } from '@/lib/sessionCookies';
/**
 * Куда вести гостя с закрытой страницы. Кука yg-version (её ставит
 * /api/app-mode каждому вошедшему при каждом открытии приложения, живёт
 * год) значит «с этого браузера уже входили» — тогда на вход. Без неё —
 * на регистрацию: так приходят новички с кнопки «Начать» на витрине, и
 * раньше их встречало «С возвращением. Рады видеть снова».
 */
const door=(req:{cookies:{has:(name:string)=>boolean}})=>req.cookies.has(APP_MODE_COOKIE)?'/login':'/register';
const protectPage = auth(req => {
  if (req.auth) return;
  const to = new URL(door(req), req.nextUrl.origin);
  to.searchParams.set('callbackUrl', req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(to);
});

export default async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  // OAuth callback form posts are checked by Auth.js state/PKCE validation.
  if(path.startsWith('/api/') && !path.startsWith('/api/auth/callback/') && !allowedMutationOrigin(req)) return NextResponse.json({error:'invalid_origin'},{status:403,headers:{'Cache-Control':'private, no-store'}});
  // API routes keep their own authentication and authorization checks.
  if(path.startsWith('/api/'))return;
  // The RMT version picker was removed: old links open the main page.
  if(path==='/versions')return NextResponse.redirect(new URL('/',req.nextUrl.origin));
  if (!needsLogin(path)) return;
  const response = await protectPage(req, { params: Promise.resolve({}) });
  // RSC prefetches and service-worker warmups may finish after sign-out.
  if (response && req.headers.get('sec-fetch-dest') !== 'document') {
    return withoutSessionRenewal(response);
  }
  return response;
}
export const config={matcher:['/api/:path*','/((?!api|_next/static|_next/image|.*\\..*).*)']};

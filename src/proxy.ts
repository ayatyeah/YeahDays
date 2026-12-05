import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { needsLogin } from '@/lib/publicPaths';
import { allowedMutationOrigin } from '@/lib/requestSecurity';
/** Guests go to the sign-in screen: it offers Microsoft, email and a link to registration. */
const door=()=>'/login';
export default auth(req=>{
  const path=req.nextUrl.pathname;
  // OAuth callback form posts are checked by Auth.js state/PKCE validation.
  if(path.startsWith('/api/') && !path.startsWith('/api/auth/callback/') && !allowedMutationOrigin(req)) return NextResponse.json({error:'invalid_origin'},{status:403,headers:{'Cache-Control':'private, no-store'}});
  // API routes keep their own authentication and authorization checks.
  if(path.startsWith('/api/'))return;
  if(path.startsWith('/admin'))return;
  if(req.auth||!needsLogin(path))return;
  const to=new URL(door(),req.nextUrl.origin);to.searchParams.set('callbackUrl',path+req.nextUrl.search);return NextResponse.redirect(to);
});
export const config={matcher:['/api/:path*','/((?!api|_next/static|_next/image|.*\\..*).*)']};

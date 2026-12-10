/** Opt-in integration tests against an isolated local database only. */
import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
const session = vi.hoisted(() => ({ uid: "" }));
vi.mock("@/auth", () => ({ auth: async () => session.uid ? { user: { id: session.uid } } : null }));
vi.mock("@/lib/geminiTutor", () => ({ geminiAvailable: () => true }));
vi.mock("@/lib/aiChat", () => ({ streamGeminiChat: async () => new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode("Complete answer")); c.close(); } }) }));
const enabled = process.env.YG_ACCOUNT_DB_TEST === "1";
describe.skipIf(!enabled)("yg account APIs on isolated PostgreSQL", () => {
 let db: typeof import("./db").prisma;
 const tag = `ygfix-${Date.now()}`;
 const ids = Array.from({length:6},(_,i)=>`${tag}-${i}`);
 const request = (path:string, body:unknown, method="PUT") => new Request(`http://localhost${path}`,{method,headers:{"Content-Type":"application/json",Origin:"http://localhost"},body:JSON.stringify(body)});
 beforeAll(async () => {
  const url=new URL(process.env.DATABASE_URL!);
  if(!["localhost","127.0.0.1"].includes(url.hostname)||!url.pathname.includes("test"))throw new Error("Isolated local test database required");
  db=(await import("./db")).prisma;
  await db.user.createMany({data:ids.map(id=>({id,name:"Integration Test"}))});session.uid=ids[0];
 });
 afterAll(async()=>{if(db){await db.user.deleteMany({where:{id:{in:ids}}});await db.aiLimit.deleteMany({where:{key:{startsWith:tag}}});await db.$disconnect();}});
 it("merges parallel offline progress and scopes all reads to the session",async()=>{
  const api=await import("@/app/api/study/progress/route");
  const results=await Promise.all([
   api.PUT(request("/api/study/progress",{data:{read:{"sqat:0":[0]},best:{"sqat:0":90}}})),
   api.PUT(request("/api/study/progress",{data:{read:{"sqat:0":[1]},best:{"sqat:0":50}}})),
  ]);expect(results.map(r=>r.status)).toEqual([200,200]);
  expect((await (await api.GET()).json()).data).toEqual({read:{"sqat:0":[0,1]},best:{"sqat:0":90},mockBest:{}});
  session.uid=ids[1];expect((await (await api.GET()).json()).data.best).toEqual({});session.uid=ids[0];
 });
 it("persists account reminders and cancels only this account's unsent queue",async()=>{
  const api=await import("@/app/api/account/reminders/route");
  await db.scheduledNotification.createMany({data:[ids[0],ids[1]].map(userId=>({userId,key:"test",fireAt:new Date(Date.now()+60000),title:"Test",body:"Test"}))});
  expect((await api.PUT(request("/api/account/reminders",{prefs:{push:false,quiet:false}}))).status).toBe(200);
  expect(await db.scheduledNotification.count({where:{userId:ids[0]}})).toBe(0);
  expect(await db.scheduledNotification.count({where:{userId:ids[1]}})).toBe(1);
  expect((await (await api.GET()).json()).prefs.push).toBe(false);
 });
 it("pages every comment, including tied timestamps, without replacing the total",async()=>{
  const api=await import("@/app/api/feed/comments/route");const at=new Date("2026-12-10T12:00:00Z");
  await db.feedComment.createMany({data:Array.from({length:155},(_,i)=>({id:`${tag}-comment-${String(i).padStart(3,"0")}`,itemId:"cn-m8",userId:ids[0],text:`Comment ${i}`,createdAt:at}))});
  const seen=new Set<string>();let cursor:string|null=null;
  do{
   const res=await api.GET(new Request("http://localhost/api/feed/comments?item=cn-m8"+(cursor?"&cursor="+cursor:"")));expect(res.status).toBe(200);
   const d=await res.json();expect(d.total).toBe(155);for(const c of d.comments){expect(seen.has(c.id)).toBe(false);seen.add(c.id);}cursor=d.nextCursor;
  }while(cursor);
  expect(seen.size).toBe(155);
 });
 it("uses the transaction connection for quotas with a five-connection pool",async()=>{
  const {dailyLimit}=await import("./aiLimit");
  const values=await Promise.all(ids.slice(0,5).map((uid,i)=>db.$transaction(async tx=>{
   await tx.user.update({where:{id:uid},data:{name:`Quota ${i}`}});
   return dailyLimit(`${tag}:quota:${uid}`,10,tx);
  },{timeout:5000})));
  expect(values).toEqual([true,true,true,true,true]);
 });
 it("returns 304 for an unchanged chat and rejects unauthenticated API reads",async()=>{
  const api=await import("@/app/api/ai/chat/route");
  await db.aiChat.create({data:{userId:ids[0],messages:[],revision:3}});
  const first=await api.GET(new Request("http://localhost/api/ai/chat"));expect(first.status).toBe(200);
  const second=await api.GET(new Request("http://localhost/api/ai/chat",{headers:{"If-None-Match":first.headers.get("etag")!}}));expect(second.status).toBe(304);expect(await second.text()).toBe("");
  session.uid="";expect((await api.GET(new Request("http://localhost/api/ai/chat"))).status).toBe(401);session.uid=ids[0];
 });
});

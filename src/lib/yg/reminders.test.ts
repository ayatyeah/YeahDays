import { expect, it } from "vitest";
import { deadlineReminders, reminderLead, reminderPrefs, reminderQuiet } from "./reminders";
it("respects the master switch, Teams exception and quiet hours", () => {
 const p = reminderPrefs({ before: "off", quiet:false });
 expect(reminderLead(p,false)).toBeNull(); expect(reminderLead(p,true)).toBe(10);
 expect(reminderLead({...p,teams:false},true)).toBeNull(); expect(reminderLead({...p,push:false},true)).toBeNull();
 expect(reminderQuiet(p)).toEqual({quietFrom:0,quietTo:0}); expect(reminderQuiet({...p,quiet:true})).toEqual({quietFrom:23,quietTo:8});
});
it("schedules only selected deadline leads using the device timezone", () => {
 const todo={id:"a",title:"SQAT: Lab is due",date:"2026-12-12",hour:12,done:false,source:"lms"};
 const prefs=reminderPrefs({dl:{d3:false,d1:true,h3:false,h1:true}});
 const rows=deadlineReminders([todo,{...todo,id:"b",done:true},{...todo,id:"c",title:"Attendance"}],prefs,-300,Date.parse("2026-12-10T00:00:00Z"));
 expect(rows.map(r=>r.fireAt.toISOString())).toEqual(["2026-12-11T07:00:00.000Z","2026-12-12T06:00:00.000Z"]);
 expect(deadlineReminders([todo],{...prefs,push:false},-300,0)).toEqual([]);
});

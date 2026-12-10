import { afterEach, expect, it } from "vitest";
import { useStudyStore } from "./useStudyStore";
afterEach(() => useStudyStore.setState({ owner:null, byOwner:{}, read:{}, best:{}, mockBest:{} }));
it("isolates accounts and ignores late replies from the previous account", () => {
 const s = () => useStudyStore.getState();
 s().activate("alice"); s().saveScore("sqat:0",90); s().markRead("sqat:0",1);
 s().activate("bob"); expect(s().best).toEqual({});
 s().mergeRemote("alice",{best:{"sqat:0":100}}); expect(s().best).toEqual({});
 s().saveScore("sqat:0",30); s().activate(null); expect(s().best).toEqual({});
 s().activate("alice"); expect(s().best["sqat:0"]).toBe(90);
 s().activate("bob"); expect(s().best["sqat:0"]).toBe(30);
});

it("forgets a deleted account in memory as well as in the persisted snapshot", () => {
 const s=useStudyStore.getState();s.activate("deleted");s.saveScore("sqat:0",90);s.activate("kept");s.saveScore("sqat:0",80);
 s.forget("deleted");expect(useStudyStore.getState().byOwner.deleted).toBeUndefined();expect(useStudyStore.getState().best["sqat:0"]).toBe(80);
 s.forget("kept");expect(useStudyStore.getState().owner).toBeNull();expect(useStudyStore.getState().best).toEqual({});
});

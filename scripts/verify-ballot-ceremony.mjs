import assert from "node:assert/strict";
import test from "node:test";
import { ballotPose, paperPoint, clipAboveLid, SLOT, CEREMONY_DURATION } from "../components/elections/ballot-ceremony-scene.ts";

const halfLength = 1.22;
const width = 2.24;
const epsilon = 1e-7;

test("paper begins upright and folds over a finite-radius hinge before approaching the slot", () => {
  const first = ballotPose(0);
  const folded = ballotPose(1030);
  assert.equal(first.fold, 0);
  assert.equal(folded.fold, Math.PI);
  const bottom = paperPoint(0,0,folded);
  const flap = paperPoint(0,halfLength*2,folded);
  assert.ok(flap[1] > bottom[1] && flap[1] < bottom[1] + .2);
  assert.ok(flap[2] > bottom[2] && flap[2] < bottom[2] + SLOT.halfDepth);
  assert.ok(Math.abs(paperPoint(width/2,0,first)[0] - paperPoint(-width/2,0,first)[0] - width) < epsilon);
});

test("every point crossing the lid passes through the actual aperture and remains inside its width", () => {
  let crossings = 0;
  for (let ms=0; ms<=CEREMONY_DURATION; ms+=5) {
    const pose=ballotPose(ms);
    for (let distance=0; distance<halfLength*2-.001; distance+=.025) {
      const next=Math.min(halfLength*2,distance+.025);
      const a=paperPoint(width/2,distance,pose);
      const b=paperPoint(width/2,next,pose);
      if ((a[1]-SLOT.y)*(b[1]-SLOT.y)<=0) {
        const fraction=(SLOT.y-a[1])/(b[1]-a[1]);
        const z=a[2]+(b[2]-a[2])*fraction;
        assert.ok(Math.abs(z) <= SLOT.halfDepth + epsilon);
        assert.ok(Math.abs(a[0]) < SLOT.halfWidth);
        crossings++;
      }
    }
  }
  assert.ok(crossings>0);
});

test("lid clipping preserves only visible geometry and removes the fully inserted ballot", () => {
  const mixed = [[-1,1,0],[1,1,0],[1,3,0],[-1,3,0]];
  const clipped=clipAboveLid(mixed);
  assert.equal(clipped.length,4);
  assert.ok(clipped.every(p=>p[1]>=SLOT.y));
  assert.equal(clipAboveLid(mixed.map(p=>[p[0],0,p[2]])).length,0);
  const end=ballotPose(CEREMONY_DURATION);
  for (let d=0;d<=halfLength*2;d+=.02) assert.ok(paperPoint(0,d,end)[1] < SLOT.y);
});

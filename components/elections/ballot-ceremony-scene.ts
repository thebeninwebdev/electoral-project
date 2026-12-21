// A small orthographic 3D scene rendered to Canvas 2D. Keeping the geometry
// in world units makes the fold, slot and occlusion identical at every size.
type Point = [number, number, number];
type ScreenPoint = [number, number];
type Surface = { points: Point[]; start: number; end: number; depth: number; normal: Point };

export const CEREMONY_DURATION = 2460;
export const SLOT = { y: 1.89, halfWidth: 1.24, halfDepth: 0.18 };
const box = { x: 1.84, z: 1.08 };
const paper = { width: 2.24, halfLength: 1.22, bend: 0.13 };
const yaw = Math.PI / 10;
const pitch = Math.PI / 7.8;
const cx = Math.cos(yaw), sx = Math.sin(yaw), cy = Math.cos(pitch), sy = Math.sin(pitch);
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const u = clamp(v); return u * u * (3 - 2 * u); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function ballotPose(ms: number) {
  const t = Math.max(0, ms);
  const fold = Math.PI * smooth((t - 160) / 770);
  const approach = smooth((t - 1030) / 570);
  const fall = clamp((t - 1600) / 365);
  return {
    fold,
    y: mix(2.67, SLOT.y + 0.035, approach) - 1.46 * fall * fall,
    z: mix(-0.018, -paper.bend / Math.PI, smooth((t - 250) / 680)),
    tilt: 0.055 * (1 - smooth((t - 500) / 420)),
  };
}

// The crease is a finite-radius arc followed by a rigid flap. At 180 degrees
// the paper has two separate layers, spaced by twice the crease radius.
export function paperPoint(x: number, distance: number, pose: ReturnType<typeof ballotPose>): Point {
  let y = distance, z = 0;
  if (distance > paper.halfLength && pose.fold > 0.00001) {
    const flap = distance - paper.halfLength;
    const curved = Math.min(flap, paper.bend);
    const angle = pose.fold * curved / paper.bend;
    const radius = paper.bend / pose.fold;
    y = paper.halfLength + radius * Math.sin(angle) + Math.max(0, flap - paper.bend) * Math.cos(pose.fold);
    z = radius * (1 - Math.cos(angle)) + Math.max(0, flap - paper.bend) * Math.sin(pose.fold);
  }
  return [x, pose.y + y * Math.cos(pose.tilt) - z * Math.sin(pose.tilt), pose.z + y * Math.sin(pose.tilt) + z * Math.cos(pose.tilt)];
}

function depth(p: Point) {
  return (p[0] * sx + p[2] * cx) * cy + p[1] * sy;
}

// Clip against the actual lid plane. The paper disappears only as it passes
// the slot, including a partially inserted ballot. No fading or shrinking.
export function clipAboveLid(points: Point[]): Point[] {
  const result: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const aIn = a[1] >= SLOT.y, bIn = b[1] >= SLOT.y;
    if (aIn) result.push(a);
    if (aIn !== bIn) {
      const q = (SLOT.y - a[1]) / (b[1] - a[1]);
      result.push([mix(a[0], b[0], q), SLOT.y, mix(a[2], b[2], q)]);
    }
  }
  return result;
}

function paperSurfaces(pose: ReturnType<typeof ballotPose>): Surface[] {
  const bounds = [0];
  if (pose.fold > 0.00001) {
    bounds.push(paper.halfLength);
    for (let i = 1; i <= 8; i++) bounds.push(paper.halfLength + paper.bend * i / 8);
  }
  bounds.push(paper.halfLength * 2);
  const surfaces: Surface[] = [];
  for (let i = 1; i < bounds.length; i++) {
    const start = bounds[i - 1], end = bounds[i], x = paper.width / 2;
    const points = [paperPoint(-x, end, pose), paperPoint(x, end, pose), paperPoint(x, start, pose), paperPoint(-x, start, pose)];
    const side = points[0].map((v, j) => v - points[3][j]);
    const length = Math.hypot(side[1], side[2]) || 1;
    surfaces.push({ points, start, end, depth: points.reduce((sum, p) => sum + depth(p), 0) / 4, normal: [0, -side[2] / length, side[1] / length] });
  }
  return surfaces.sort((a, b) => a.depth - b.depth);
}

function makePaper(practice: boolean, back: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 654;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  g.fillStyle = "#f6f3e7";
  g.fillRect(0, 0, 600, 654);
  // A repeatable, extremely fine paper grain, baked once per scene.
  let seed = 1939;
  for (let i = 0; i < 6800; i++) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % 600;
    seed = (seed * 16807) % 2147483647;
    const y = seed % 654;
    g.fillStyle = i % 2 ? "rgba(95,83,50,.032)" : "rgba(255,255,255,.16)";
    g.fillRect(x, y, 1, 1);
  }
  if (back) {
    return canvas;
  }
  g.fillStyle = "#264b3c";
  g.fillRect(36, 36, 528, 7);
  g.font = "600 15px Arial, sans-serif";
  g.fillText("ELECTORAL PROJECT", 36, 82);
  g.font = "500 42px Georgia, serif";
  g.fillText(practice ? "Practice ballot" : "Ballot paper", 36, 139);
  g.fillStyle = "#66776b";
  g.font = "15px Arial, sans-serif";
  g.fillText("ACADEMIC SIMULATION", 36, 174);
  g.strokeStyle = "#aeb8a9";
  g.lineWidth = 1.8;
  g.strokeRect(36, 205, 528, 398);
  for (let i = 0; i < 4; i++) {
    const y = 205 + i * 99.5;
    if (i) { g.beginPath(); g.moveTo(36, y); g.lineTo(564, y); g.stroke(); }
    g.strokeRect(490, y + 30, 37, 37);
    g.fillStyle = "#c8cfc3";
    g.fillRect(62, y + 26, 218, 8);
    g.fillRect(62, y + 49, 145, 5);
  }
  return canvas;
}

export function createBallotScene(ctx: CanvasRenderingContext2D, practiceMode: boolean) {
  const frontPaper = makePaper(practiceMode, false);
  const backPaper = makePaper(practiceMode, true);

  function draw(width: number, height: number, ms: number) {
    if (width <= 0 || height <= 0) return;
    const scale = Math.min(width / 5.0, height / 6.3);
    const originX = width / 2, originY = height / 2;
    const project = (p: Point): ScreenPoint => [
      originX + (p[0] * cx - p[2] * sx) * scale,
      originY + ((p[0] * sx + p[2] * cx) * sy - (p[1] - 2.43) * cy) * scale,
    ];
    function path(points: Point[]) {
      ctx.beginPath();
      points.forEach((p, i) => { const [x, y] = project(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.closePath();
    }
    function face(points: Point[], fill: string | CanvasGradient, stroke?: string, lineWidth = .65) {
      path(points); ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.lineWidth = lineWidth; ctx.strokeStyle = stroke; ctx.stroke(); }
    }
    function line(a: Point, b: Point, stroke: string, w = 1) {
      const [x, y] = project(a), [u, v] = project(b);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(u, v);
      ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke();
    }
    function gradient(a: Point, b: Point, colors: string[]) {
      const p = project(a), q = project(b);
      const g = ctx.createLinearGradient(...p, ...q);
      colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
      return g;
    }
    const top = (x0: number, x1: number, z0: number, z1: number, y = SLOT.y): Point[] => [[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]];
    const front = (x0: number, x1: number, y0: number, y1: number, z = box.z): Point[] => [[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
    function ellipseShadow(point: Point, rx: number, ry: number, strength: number) {
      const [x, y] = project(point);
      ctx.save(); ctx.translate(x, y); ctx.scale(rx * scale, ry * scale);
      const g = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
      g.addColorStop(0, "rgba(0,0,0," + strength + ")");
      g.addColorStop(.58, "rgba(0,0,0," + (strength * .6) + ")");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
    }
    function onFront(x: number, y: number, z: number, fn: () => void) {
      const p = project([x,y,z]), u = project([x+1,y,z]), v = project([x,y-1,z]);
      ctx.save(); ctx.transform((u[0]-p[0])/scale,(u[1]-p[1])/scale,(v[0]-p[0])/scale,(v[1]-p[1])/scale,...p); fn(); ctx.restore();
    }

    ctx.clearRect(0, 0, width, height);
    const pose = ballotPose(ms);
    const { x, z } = box, h = SLOT.y, slotX = SLOT.halfWidth, slotZ = SLOT.halfDepth;
    const surfaces = paperSurfaces(pose);
    // Ground contact and soft studio shadow.
    ellipseShadow([.08,0,.12], 2.34, .54, .58);
    ellipseShadow([.05,0,.04], 1.99, .26, .34);

    // Recessed base, body, and the right wall (each drawn from world coordinates).
    face(front(-x-.045,x+.045,0,.115,z+.045), "#203f35", "#2a5143");
    face([[x+.045,0,-z-.045],[x+.045,0,z+.045],[x+.045,.115,z+.045],[x+.045,.115,-z-.045]], "#17352d");
    face([[x,.1,-z],[x,.1,z],[x,h-.18,z],[x,h-.18,-z]], gradient([x,h,-z],[x,0,z],["#42665b","#203d35","#102e27"]), "#365649");
    face(front(-x,x,.1,h-.18), gradient([-x,h,z],[x,.1,z],["#718d7d","#4b6e5e","#2c5244"]), "#57776a");
    // Inset face with a subtle bevel, plus a separate identifying plaque.
    face(front(-x+.12,x-.12,.22,h-.3,z+.003), gradient([-x,h,z],[x,.05,z],["#688776","#456858","#305446"]), "rgba(174,203,184,.36)");
    line([-x+.13,.23,z+.01],[x-.13,.23,z+.01],"rgba(17,43,34,.6)",.8);
    face(front(-1.15,1.15,.57,1.28,z+.012), "#d9dfcc", "#a3b3a0");
    onFront(0,1.12,z+.02,()=>{
      ctx.textAlign = "center";
      ctx.fillStyle = "#315044";
      ctx.font = "600 " + (scale*.19) + "px Georgia, serif";
      ctx.fillText("BALLOT BOX",0,scale*.13);
      ctx.font = "600 " + (scale*.085) + "px Arial, sans-serif";
      ctx.fillText("ACADEMIC SIMULATION",0,scale*.34);
      ctx.strokeStyle = "#aebba6"; ctx.lineWidth = .65;
      ctx.beginPath(); ctx.moveTo(-scale*.78,scale*.21);ctx.lineTo(scale*.78,scale*.21);ctx.stroke();
    });
    // Thick, chamfered lid. Main slot is a genuine gap between lid faces.
    const lx = x+.075, lz = z+.075;
    face([[lx,h-.2,-lz],[lx,h-.2,lz],[lx,h,lz],[lx,h,-lz]], gradient([lx,h,-lz],[lx,h-.2,lz],["#8a9e86","#536d59"]), "#9aac92");
    face(front(-lx,lx,h-.2,h,lz), gradient([-lx,h,lz],[lx,h-.2,lz],["#b9c7ad","#829b80","#718a72"]), "#a1b49a");
    line([-lx,h-.19,lz],[lx,h-.19,lz],"rgba(5,30,21,.5)",scale*.018);
    // Four lid boards surround the opening; the cavity has a visible inner wall.
    face(top(-slotX,slotX,-slotZ,slotZ,h-.19),"#14251f");
    face([[-slotX,h,-slotZ],[slotX,h,-slotZ],[slotX,h-.19,-slotZ],[-slotX,h-.19,-slotZ]], "#2b3f32");
    face([[slotX,h,-slotZ],[slotX,h,slotZ],[slotX,h-.19,slotZ],[slotX,h-.19,-slotZ]],"#30483c");
    const lid = gradient([-lx,h,-lz],[lx,h,lz],["#e1e5d0","#b9c9ac","#9cb395"]);
    const lidPanels = [
      top(-lx,lx,-lz,-slotZ), top(-lx,-slotX,-slotZ,slotZ),
      top(slotX,lx,-slotZ,slotZ), top(-lx,lx,slotZ,lz),
    ];
    path(top(-lx,lx,-lz,lz));
    const aperture = top(-slotX,slotX,-slotZ,slotZ);
    aperture.forEach((point,index) => {
      const [px,py] = project(point);
      if (index === 0) ctx.moveTo(px,py);
      else ctx.lineTo(px,py);
    });
    ctx.closePath();
    ctx.fillStyle = lid;
    ctx.fill("evenodd");
    // Soft projected shadow from the ballot onto the lid. It moves toward the
    // opening as the paper descends; the opening itself remains unpainted.
    const exposed = surfaces.flatMap(s => clipAboveLid(s.points));
    if (exposed.length > 0) {
      const lowest = Math.min(...exposed.map(p => p[1]));
      const distance = lowest - h;
      const shadowCenter = (pose.z + .25 + distance * .36);
      for (const panel of lidPanels) {
        ctx.save();
        path(panel); ctx.clip();
        ellipseShadow([.13 + distance*.24,h,shadowCenter],1.38 + distance*.21,.19 + distance*.16,.22/(1+distance));
        ctx.restore();
      }
    }
    line([-lx,h,lz],[lx,h,lz],"#e0e7cf",1.15);
    line([-lx,h,-lz],[-lx,h,lz],"#e6e9d5",1);
    line([lx,h,-lz],[lx,h,lz],"#738f76",1);
    line([-slotX,h,slotZ],[slotX,h,slotZ],"#e2e6ce",1.3);
    line([-slotX,h,-slotZ],[slotX,h,-slotZ],"#758a73",.85);
    line([-slotX,h,slotZ],[-slotX,h,-slotZ],"#cad5ba",.8);
    line([slotX,h,slotZ],[slotX,h,-slotZ],"#728a70",.8);
    // Latches visibly connect the lid to the body.
    for(const side of [-1,1]) {
      const x0 = side*1.53;
      face(front(x0-.095,x0+.095,h-.32,h-.07,lz+.015),gradient([x0-.1,h,lz],[x0+.1,h-.32,lz],["#dee4ce","#7a8d79"]), "#627966");
      face(front(x0-.051,x0+.051,h-.26,h-.12,lz+.018),"#a9bba2","#c7d3ba");
    }

    // A real paper surface, with front/back artwork and a curved crease.
    // Once crossing the lid, the projected geometry is clipped at the slot.
    const visible = surfaces.filter(s => s.points.some(p=>p[1] >= h));
    if (!visible.length) return;
    for (const surface of visible) {
      const clipped = clipAboveLid(surface.points);
      if (clipped.length < 3) continue;
      const [a,b,,d] = surface.points.map(project);
      const normal = surface.normal;
      const facingCamera = normal[1] * sy + normal[2] * cx * cy > 0;
      const normalSign = facingCamera ? 1 : -1;
      const light = normalSign * (normal[1]*.65 + normal[2]*.7);
      const texture = facingCamera ? frontPaper : backPaper;
      const sourceY = (1 - surface.end / (paper.halfLength*2)) * texture.height;
      const sourceHeight = (surface.end-surface.start)/(paper.halfLength*2)*texture.height;
      ctx.save();
      path(clipped); ctx.clip();
      ctx.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1]);
      ctx.drawImage(texture,0,sourceY,texture.width,sourceHeight,0,0,1,1);
      ctx.fillStyle = "rgba(32,49,37,"+ (.04+Math.max(0,.75-light)*.24) +")";
      ctx.fillRect(0,0,1,1);
      ctx.restore();
      // Only physical paper edges receive a stroke; no artificial crease line.
      const edgeColor = "rgba(87,95,72,.40)";
      ctx.save(); path(clipped); ctx.clip();
      line(surface.points[0],surface.points[3],edgeColor,.8);
      line(surface.points[1],surface.points[2],edgeColor,.8);
      if(surface.start===0) line(surface.points[3],surface.points[2],edgeColor,.9);
      if(surface.end===paper.halfLength*2) line(surface.points[0],surface.points[1],edgeColor,.9);
      ctx.restore();
    }
  }

  return { draw };
}

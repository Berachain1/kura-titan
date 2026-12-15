const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
let seed = 43;
function rand() {
  return (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const sky = group(scene),
  deep = group(scene),
  shore = group(scene),
  wood = mat(0xb77446),
  sand = mat(0xffdc9e),
  green = mat(0x198659),
  lime = mat(0x6cab42),
  rock = mat(0x52696a),
  red = mat(0xe54936),
  yellow = mat(0xffbb28),
  aqua = mat(0x09aeb4);
const water = mesh(
  scene,
  new T.PlaneGeometry(350, 350),
  new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    uniforms: { t: { value: 0 }, light: { value: 1 } },
    vertexShader:
      "varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
    fragmentShader: `varying vec3 p;uniform float t,light;
float hash(vec2 p){return fract(sin(dot(mod(p,256.),vec2(41.31,73.72)))*22578.21);}
float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float swell(vec2 p){return .56*noise(p+vec2(.31*t,.13*t))+.27*noise(p*2.14-vec2(.2*t,t*.38))+.17*noise(p*5.7+vec2(t*.6,0));}
void main(){
vec2 q=p.xz*vec2(.64,1.45);float a=swell(q);vec3 n=normalize(vec3((swell(q+vec2(.08,0))-a)*3.,1.,(swell(q+vec2(0,.08))-a)*4.));
vec3 v=normalize(cameraPosition-p);float f=pow(1.-abs(dot(n,v)),3.);
float shoal=(1.-smoothstep(-32.,-8.,p.z+9.*noise(p.xz*.14)))+noise(p.xz*.067)*.57;
vec3 col=mix(vec3(.004,.076,.155),vec3(.008,.59,.49),min(1.,shoal))*(.73+.46*a);
float spec=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.23,.84,-.51)))),80.);
col=mix(col,vec3(.38,.66,.89),.075+f*.86)+vec3(1.,.94,.78)*spec*.78;
float alpha=min(.98,.77+f+.12*spec);
if(cameraPosition.y<0.){
 float visibility=1.-smoothstep(12.,54.,length(cameraPosition-p));
 col=mix(vec3(.006,.14,.2),vec3(.09,.48,.54)*(.84+.23*a),visibility);
 alpha=.78*visibility;
}
gl_FragColor=vec4(col*light,alpha);
#include <colorspace_fragment>
}`,
  }),
);
water.rotation.x = -pi / 2;
box(deep, mat(0x4fafac), 0, -10.4, 0, 260, 0.6, 260);
const low = new T.IcosahedronGeometry(1, 1);
function blob(p, m, x, y, z, w, h, l) {
  let o = mesh(p, low, m, x, y, z);
  o.scale.set(w, h, l);
  return o;
}
for (let i = 0; i < 38; i++) {
  let a = i * 2.4,
    x = 85 * sin(a),
    z = 85 * cos(a),
    h = 6 + rand() * 29;
  blob(sky, rock, x, 0, z, 14, h, 15);
  blob(sky, green, x, h * 0.42, z, 13, h * 0.75, 14);
  blob(sky, white, x, 35 + rand() * 8, z, 18, 2.2, 6);
}
blob(shore, sand, 0, -1, -53, 47, 5, 23);
for (let i = 0; i < 19; i++) {
  let x = rand() * 64 - 32,
    z = -40 - rand() * 8,
    y = 3 + rand() * 3;
  disk(sky, wood, x, y, z, 0.23, y, 0.23);
  for (let j = 0; j < 7; j++) {
    let g = group(sky, x, y * 1.48, z);
    g.rotation.y = j * 0.9;
    blob(g, j % 2 ? lime : green, 1.6, 0, 0, 2, 0.22, 0.68).rotation.z = -0.27;
  }
}
for (let x of [-11, 0, 11]) {
  box(sky, white, x, 4, -36, 8, 5, 6);
  mesh(sky, new T.ConeGeometry(6.6, 3, 4), blue, x, 8, -36).rotation.y = pi / 4;
  box(sky, black, x, 4.8, -32.94, 6, 1, 0.1);
}
for (let i = 0; i < 28; i++)
  box(shore, wood, 0, 1, -34 + i * 0.5, 30, 0.35, 0.48);
for (let x = -14; x <= 14; x += 4) {
  disk(shore, wood, x, -3, -21, 0.24, 10, 0.24);
  disk(shore, led, x, 2, -21, 0.26, 0.25, 0.26);
}
label(shore, "TITAN   /   MARINE LAB", 0, 6, -32.8, 7, 1);
for (let i = 0; i < 3; i++) {
  box(shore, [aqua, yellow, red][i], i * 3 - 3, 2, -25, 2.7, 1.8, 3);
  label(shore, ["PET", "METAL", "OTHER"][i], i * 3 - 3, 2, -23.48, 2, 0.54);
}
const seaLife = [],
  corals = [];
for (let i = 0; i < 85; i++) {
  let x = rand() * 110 - 55,
    z = i < 40 ? 32 + rand() * 9 : rand() * 46 - 13,
    y = -9.9;
  blob(deep, rock, x, y, z, 2, 1.3, 2);
  for (let k = 0; k < 6; k++)
    corals.push([
      x + (k - 3) * 0.32,
      y + 1,
      z,
      (k - 3) * -0.22,
      rand() + 0.4,
      [red, orange, lime, aqua][i % 4],
    ]);
}
let coral = new T.InstancedMesh(low, mat(0xffffff), corals.length);
deep.add(coral);
corals.forEach(([x, y, z, a, h, m], i) => {
  let o = new T.Object3D();
  o.position.set(x, y, z);
  o.rotation.z = a;
  o.scale.set(0.17, h, 0.22);
  o.updateMatrix();
  coral.setMatrixAt(i, o.matrix);
  coral.setColorAt(i, m.color);
});
for (let i = 0; i < 39; i++) {
  let f = group(deep);
  seaLife.push(f);
  blob(f, i % 2 ? orange : yellow, 0, 0, 0, 0.12, 0.22, 0.45);
  blob(f, white, 0, 0, 0, 0.125, 0.23, 0.09);
  blob(f, orange, 0, 0, -0.45, 0.05, 0.21, 0.13);
  egg(f, black, 0.08, 0.05, 0.27, 0.05, 0.05, 0.05);
}
const dust = put(
  deep,
  new T.Points(
    new T.BufferGeometry().setFromPoints(
      Array.from({ length: 3800 }, () =>
        V(rand() * 100 - 50, -rand() * 10, rand() * 54 - 18),
      ),
    ),
    new T.PointsMaterial({ size: 0.04, color: 0xbcffff }),
  ),
);
let rain = put(
  sky,
  new T.Points(
    new T.BufferGeometry().setFromPoints(
      Array.from({ length: 6000 }, () =>
        V(rand() * 110 - 55, rand() * 50, rand() * 95 - 46),
      ),
    ),
    new T.PointsMaterial({ size: 0.09, color: 0xffffff }),
  ),
);
function makeBoat(i) {
  let g = group(scene);
  for (let s of [-1, 1]) {
    egg(g, white, 2 * s, 0.04, 0, 0.7, 1, 4.4);
    egg(g, aqua, 2 * s, 0.32, 0, 0.72, 0.5, 4.4);
    disk(g, black, s * 1.7, 1.36, 1.35, 0.26, 0.44, 0.26);
    disk(g, white, s * 1.7, 1.63, 1.35, 0.32, 0.18, 0.32);
    disk(g, led, s * 1.7, 1.54, 1.35, 0.31, 0.06, 0.31);
  }
  box(g, steel, 0, 0.94, 0, 5.4, 0.4, 7.3);
  box(g, white, 0, 2, -1.7, 4, 2, 3);
  box(g, blue, 0, 2.42, -1.7, 4.12, 0.88, 3.15);
  box(g, white, 0, 3, -1.7, 4.4, 0.2, 3.4);
  for (let x of [-1, 1]) box(g, blue, x, 3.14, -1.7, 1.87, 0.1, 3);
  disk(g, orange, 0, 3.2, 2, 0.21, 4.3, 0.21);
  let fixed = box(g, yellow, 0, 5.35, 3.5, 0.34, 0.34, 5);
  label(g, "TITAN 0" + (i + 1), 0, 1.61, -0.18, 2.9, 0.58);
  for (let side of [-1, 1]) {
    for (let n = -3; n <= 3; n++)
      disk(g, white, side * 2.55, 1.54, n, 0.035, 0.84, 0.035);
    box(g, white, side * 2.55, 1.97, 0, 0.06, 0.06, 6.15);
    for (let z of [-2, 0, 2])
      mesh(
        g,
        new T.TorusGeometry(0.32, 0.092, 7, 22),
        black,
        side * 2.72,
        0.89,
        z,
      ).rotation.y = pi / 2;
    box(g, side > 0 ? red : led, side * 2, 3.2, -0.1, 0.25, 0.22, 0.2);
  }
  disk(g, white, 0, 3.65, -2, 0.05, 1.36, 0.05);
  box(g, white, 0, 4.2, -2, 1.2, 0.15, 0.14);
  let rope = box(scene, black, 0, 0, 0, 0.05, 1, 0.05);
  return { g, rope, fixed, boom: box(scene, yellow, 0, 0, 0, 0.3, 0.3, 1) };
}
// Port, aquaculture buoys, rays and ambient marine life
for (let x of [-11, 0, 11]) {
  for (let j = -3; j <= 3; j++)
    box(sky, wood, x + j, 4.8, -32.85, 0.078, 1.16, 0.1);
  box(sky, wood, x, 2.29, -32.8, 1.6, 2.9, 0.21);
  for (let j of [-1, 1]) {
    disk(shore, steel, x + 3 * j, 2.7, -28, 0.075, 3.6, 0.075);
    egg(shore, led, x + 3 * j, 4.56, -28, 0.2, 0.25, 0.2);
  }
}
for (let x of [-10, 10])
  for (let j = 0; j < 4; j++) {
    let g = group(shore, x + (j % 2) * 1.5, 1.88, -26 + 2 * Math.floor(j / 2));
    box(g, wood, 0, 0, 0, 1.4, 1.4, 1.4);
    for (let s of [-1, 1]) box(g, steel, 0.45 * s, 0, 0, 0.09, 1.44, 1.44);
  }
for (let j = -6; j <= 6; j++)
  mesh(
    shore,
    new T.TorusGeometry(0.51, 0.16, 8, 22),
    black,
    j * 2.25,
    0.82,
    -20.25,
  );
let rays = [],
  birds = [];
for (let i = 0; i < 6; i++) {
  let g = group(deep);
  rays.push(g);
  blob(g, steel, 0, 0, 0, 1.27, 0.11, 0.73);
  blob(g, black, 0, 0, -1, 0.04, 0.04, 0.85);
  let bird = group(sky);
  birds.push(bird);
  for (let s of [-1, 1])
    blob(bird, white, s * 0.68, 0, 0, 0.77, 0.068, 0.26).rotation.z = s * 0.24;
}
let ripples = mesh(
  deep,
  new T.PlaneGeometry(130, 120),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: { value: 0 } },
    vertexShader:
      "varying vec2 st;void main(){st=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float t;varying vec2 st;void main(){vec2 p=st;float q=sin(p.x*2.+sin(p.y*2.+t))+cos(p.y*2.4+.6*t+sin(p.x))+sin(p.y+p.x+.5*t);gl_FragColor=vec4(.55,1.,.95,.24*pow(max(0.,1.-abs(q)*.48),6.));}`,
  }),
  0,
  -10,
  0,
);
ripples.rotation.x = -pi / 2;
function ambient() {
  ripples.material.uniforms.t.value = t;
  rays.forEach((g, i) => {
    let a = t * 0.09 + i * 1.12;
    g.position.set(20 * sin(a), -6.3 + 0.35 * sin(2 * t + i), 12 + 12 * cos(a));
    g.rotation.y = a + pi / 2;
    g.rotation.z = 0.12 * sin(t + i);
    birds[i].position.set(28 * sin(a), 11 + sin(2 * t + i), -17 + 15 * cos(a));
    birds[i].rotation.y = g.rotation.y;
  });
}

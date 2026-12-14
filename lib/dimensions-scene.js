// Shared geometry for the homepage. The standalone HTML includes this module inline.
export function createDimensions(THREE) {
  const { Vector3, Vector2, MathUtils } = THREE;
  const { lerp, smoothstep, damp } = MathUtils;
  const tau = Math.PI * 2;
  const amber = 0xf5a524;
  const root = new THREE.Group();
  const sculpture = new THREE.Group();
  root.add(sculpture);

  const midpoint = (a, b) => a.clone().lerp(b, 0.5);
  const center = ([a, b, c]) => a.clone().add(b).add(c).divideScalar(3);
  const halo = [];
  // Two stepped rings enclose a recessed channel with a clear opening at the center.
  const rim = (i, ring, side) => {
    const angle = tau * i / 12 + Math.PI / 12;
    const radii = [0.64, i % 2 === 0 ? 1.15 : 1.28];
    return new Vector3(Math.cos(angle) * radii[ring], Math.sin(angle) * radii[ring] * 1.46, side * (ring ? 0.14 : 0.49));
  };
  for (const side of [1, -1]) {
    for (let i = 0; i < 12; i++) {
      const a = rim(i, 0, side), b = rim(i + 1, 0, side);
      const c = rim(i + 1, 1, side), d = rim(i, 1, side);
      halo.push([a, b, d], [b, c, d]);
    }
  }

  // Eight octahedral faces become six raised panels each.
  const lantern = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const a = new Vector3(sx * 1.57, 0, 0);
    const b = new Vector3(0, sy * 1.65, 0);
    const c = new Vector3(0, 0, sz * 1.46);
    const hub = center([a, b, c]).multiplyScalar(1.67);
    const seam = [a, midpoint(a, b).multiplyScalar(1.16), b, midpoint(b, c).multiplyScalar(1.16), c, midpoint(c, a).multiplyScalar(1.16)];
    seam.forEach((vertex, i) => lantern.push([vertex, seam[(i + 1) % seam.length], hub]));
  }

  const outline = [[-0.85, 0.95], [-0.04, 1.88], [0.48, 1.88], [0.48, -1.88], [-0.23, -1.88], [-0.23, 0.82], [-0.51, 0.56]]
    .map(([x, y]) => new Vector2(x + 0.12, y));
  const numeral = [];
  const raised = (i, z) => new Vector3(outline[i].x, outline[i].y, z);
  function split(a, b, c) {
    const seam = midpoint(a, b);
    numeral.push([a, seam, c], [seam, b, c]);
  }
  for (const z of [-0.31, 0.31]) {
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outline, [])) {
      split(raised(a, z), raised(b, z), raised(c, z));
    }
  }
  outline.forEach((_, i) => {
    const j = (i + 1) % outline.length;
    const a = raised(i, -0.31), b = raised(j, -0.31);
    const c = raised(j, 0.31), d = raised(i, 0.31);
    split(a, b, c);
    split(c, d, a);
  });

  // Match panels by height so the lowest panels stay low as the forms change.
  for (const form of [halo, lantern, numeral]) {
    const order = triangle => {
      const p = center(triangle);
      return Math.round(p.y * 4) * tau + Math.atan2(p.z, p.x);
    };
    form.sort((a, b) => order(a) - order(b));
  }

  function geometry(vertices) {
    const result = new THREE.BufferGeometry();
    result.setAttribute("position", new THREE.BufferAttribute(new Float32Array(vertices * 3), 3).setUsage(THREE.DynamicDrawUsage));
    return result;
  }

  const panelCount = lantern.length;
  const shell = geometry(panelCount * 18);
  const colors = new Float32Array(panelCount * 18 * 3);
  const graphite = new THREE.Color(0x111111);
  const bronze = new THREE.Color(0x513518);
  for (let i = 0; i < panelCount; i++) {
    const tone = graphite.clone().lerp(bronze, 0.13 + (i % 7) * 0.085);
    for (let j = 0; j < 18; j++) tone.toArray(colors, (i * 18 + j) * 3);
  }
  shell.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const skin = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  function add(parent, object) {
    object.frustumCulled = false;
    parent.add(object);
  }
  add(sculpture, new THREE.Mesh(shell, skin));

  const lattice = geometry(panelCount * 18);
  const projected = geometry(lattice.getAttribute("position").count);
  const wire = new THREE.LineBasicMaterial({ color: amber, transparent: true, opacity: 0.8 });
  const shadow = new THREE.LineBasicMaterial({ color: 0xb86a00, transparent: true, opacity: 0.17, depthWrite: false });
  add(sculpture, new THREE.LineSegments(lattice, wire));
  add(root, new THREE.LineSegments(projected, shadow));

  // A procedural glow avoids image assets and leaves the panel openings visible.
  const glowMat = new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(amber) }, strength: { value: 0 } },
    vertexShader: `
      varying vec2 at;
      void main() {
        at = uv;
        vec4 center = modelViewMatrix * vec4(0., 0., 0., 1.);
        center.xy += position.xy * length(modelMatrix[0].xyz);
        gl_Position = projectionMatrix * center;
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      uniform float strength;
      varying vec2 at;
      void main() {
        float fade = max(0., 1. - length(at - .5) * 2.);
        gl_FragColor = vec4(tint, pow(fade, 3.) * strength);
        #include <colorspace_fragment>
      }
    `,
    depthWrite: false, transparent: true
  });
  const glowGeometry = new THREE.PlaneGeometry(4.4, 4.4);
  add(sculpture, new THREE.Mesh(glowGeometry, glowMat));

  const dust = geometry(360);
  const sparkMat = new THREE.PointsMaterial({ color: amber, size: 0.026, transparent: true, opacity: 0.88, depthWrite: false });
  add(sculpture, new THREE.Points(dust, sparkMat));

  const vertices = [new Vector3(), new Vector3(), new Vector3()];
  const apertures = vertices.map(() => new Vector3());
  const struts = vertices.map(() => new Vector3());
  const pivot = new Vector3(), scratch = new Vector3(), particle = new Vector3();
  const axisY = new Vector3(0, 1, 0);
  const panelMotion = lantern.map((tri, i) => ({
    axis: center(tri).normalize(),
    hinge: tri[1].clone().sub(tri[0]).normalize(),
    phase: (i % 9) / 8,
  }));
  let scroll = 0, time = 0, pointerX = 0, pointerY = 0;

  function update(target, dt, width, height, x, y, reduced) {
    scroll = reduced ? target : damp(scroll, target, 8, dt);
    if (!reduced) time += dt;
    pointerX = reduced ? 0 : damp(pointerX, x, 3, dt);
    pointerY = reduced ? 0 : damp(pointerY, y, 3, dt);

    const p = reduced ? (scroll < 1 / 3 ? 0 : scroll < 2 / 3 ? 0.5 : 1) : scroll;
    const unfold = smoothstep(p, 0.33, 0.47);
    const assemble = smoothstep(p, 0.68, 0.92);
    const middle = unfold * (1 - assemble);
    const breath = 0.5 + 0.5 * Math.sin(time * 1.7);
    const formSize = Math.min(width / 4.45, height / 4.45);
    root.scale.setScalar(formSize);
    sculpture.rotation.set(-0.12 + pointerY * 0.11 + middle * 0.21, -0.33 + pointerX * 0.24 + middle * (0.58 * Math.sin(time * 0.5) + (p - 0.5) * 2), 0.04 - middle * 0.15);
    sculpture.scale.setScalar(0.98 + breath * 0.035);
    sculpture.updateMatrix();
    glowMat.uniforms.strength.value = 0.19 + middle * (0.38 + breath * 0.26);
    shadow.opacity = 0.095 + middle * 0.12;

    const skinPosition = shell.getAttribute("position");
    const wirePosition = lattice.getAttribute("position");
    const shadowPosition = projected.getAttribute("position");
    const dustPosition = dust.getAttribute("position");
    const write = (buffer, index, v) => buffer.setXYZ(index, v.x, v.y, v.z);
    for (let i = 0; i < panelCount; i++) {
      const { axis, hinge, phase } = panelMotion[i];
      const delay = phase * 0.045;
      const opening = smoothstep(p - delay, 0.33, 0.47);
      const closing = smoothstep(p - delay, 0.68, 0.92);
      const spread = Math.sin(Math.PI * opening) * 0.88 + Math.sin(Math.PI * closing) * 1.12;
      pivot.set(0, 0, 0);
      vertices.forEach((v, j) => {
        v.copy(halo[i][j]).lerp(lantern[i][j], opening).lerp(numeral[i][j], closing);
        pivot.addScaledVector(v, 1 / 3);
      });
      vertices.forEach((v, j) => {
        v.sub(pivot).applyAxisAngle(hinge, spread * (phase - 0.45) * 2.6).add(pivot).addScaledVector(axis, spread);
        const inset = lerp(0.37, lerp(0.22, 0.54, phase), middle) + 0.04 * closing;
        apertures[j].copy(v).lerp(pivot, inset);
        struts[j].copy(v).lerp(pivot, lerp(0.78, 0.56, middle));
      });
      for (let j = 0; j < 3; j++) {
        const k = (j + 1) % 3;
        const a = vertices[j], b = vertices[k], c = apertures[k], d = apertures[j];
        [a, b, c, a, c, d].forEach((v, n) => write(skinPosition, i * 18 + j * 6 + n, v));
        [a, b, d, c, d, struts[(j + 2) % 3]].forEach((v, n) => {
          const index = i * 18 + j * 6 + n;
          write(wirePosition, index, v);
          scratch.copy(v).applyMatrix4(sculpture.matrix);
          // Project the lattice onto a plane behind the form with an offset light.
          const reach = 3.8 / (5.6 - scratch.z);
          shadowPosition.setXYZ(index, -0.52 + (scratch.x + 0.52) * reach, -0.46 + (scratch.y + 0.46) * reach, -2.6);
        });
      }
    }

    for (let i = 0; i < dustPosition.count; i++) {
      const a = i * 2.399963 + time * 0.36;
      const flicker = Math.sin(i * 47.7) * 0.5 + 0.5;
      const band = 0.88 + flicker * 0.22;
      particle.set(Math.cos(a) * band, Math.sin(a) * band * 1.46, 0.40 * Math.sin(i * 3.3));
      const core = (0.12 + flicker ** 2 * 1.33) * (0.91 + breath * 0.17);
      particle.lerp(scratch.set(Math.cos(a) * core, Math.sin(i * 1.13) * core, Math.sin(a) * core), unfold);
      scratch.set(Math.cos(a) * (1.39 + flicker * 0.2), Math.sin(a) * 0.55, Math.sin(a) * 0.74);
      scratch.applyAxisAngle(axisY, -0.28);
      scratch.y += scratch.x * 0.39 - 0.35;
      particle.lerp(scratch, assemble);
      write(dustPosition, i, particle);
    }
    for (const attribute of [skinPosition, wirePosition, dustPosition, shadowPosition]) attribute.needsUpdate = true;
  }

  function dispose() {
    for (const resource of [shell, lattice, dust, projected, glowGeometry, skin, wire, shadow, sparkMat, glowMat]) resource.dispose();
  }
  return { root, update, dispose };
}

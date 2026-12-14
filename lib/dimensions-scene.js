// The standalone prototype inlines this engine so it can be opened as a single file.
export function createDimensions(THREE) {
  const { Vector2, Vector3, Color, MathUtils } = THREE;
  const { damp, lerp, smoothstep } = MathUtils;
  const tau = Math.PI * 2;
  const root = new THREE.Group();
  const sculpture = new THREE.Group();
  root.add(sculpture);

  const centroid = ([a, b, c]) => a.clone().add(b).add(c).divideScalar(3);
  // A closed, triangular-section lantern wraps around the opening of the zero.
  const halo = [];
  const sections = 10;
  const profile = [[1.27, 0], [0.69, 0.43], [0.69, -0.43]];
  function rim(i, side) {
    const angle = (i + 0.5) * tau / sections;
    const [radius, depth] = profile[side];
    const ridge = (i % 2 === 0 ? 1 : -1) * (side === 0 ? 0.09 : 0.04);
    return new Vector3(
      (radius + ridge) * Math.cos(angle),
      (radius + ridge * 0.55) * Math.sin(angle) * 1.47,
      depth * (i % 2 === 0 ? 1.15 : 0.91),
    );
  }
  for (let i = 0; i < sections; i++) {
    for (let side = 0; side < profile.length; side++) {
      const next = (side + 1) % profile.length;
      const a = rim(i, side), b = rim(i + 1, side);
      const c = rim(i + 1, next), d = rim(i, next);
      if ((i + side) % 2 === 0) halo.push([a, b, c], [a, c, d]);
      else halo.push([a, b, d], [b, c, d]);
    }
  }

  // Each triangular face rises to a shallow apex, producing 20 interlocking pyramids.
  const crystal = [];
  const seed = new THREE.IcosahedronGeometry(1.48, 0);
  const seedPosition = seed.getAttribute("position");
  for (let i = 0; i < seedPosition.count; i += 3) {
    const corners = [0, 1, 2].map(offset => new Vector3().fromBufferAttribute(seedPosition, i + offset));
    const peak = centroid(corners).setLength(1.83);
    for (const v of [...corners, peak]) v.y *= 1.018;
    corners.forEach((vertex, j) => crystal.push([vertex, corners[(j + 1) % 3], peak]));
  }
  seed.dispose();

  const outline = [[-0.93, 0.79], [-0.02, 1.88], [0.49, 1.88], [0.49, -1.88], [-0.24, -1.88], [-0.24, 0.67], [-0.57, 0.41]]
    .map(([x, y]) => new Vector2(x + 0.14, y));
  const oneDepth = 0.35;
  const point = (i, z) => new Vector3(outline[i].x, outline[i].y, z);
  const column = [];
  function raisePanel(a, b, c, direction, rise) {
    const peak = centroid([a, b, c]).addScaledVector(direction, rise);
    column.push([a, b, peak], [b, c, peak], [c, a, peak]);
  }
  for (const side of [1, -1]) {
    const direction = new Vector3(0, 0, side);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outline, [])) {
      const z = side * oneDepth;
      raisePanel(point(a, z), point(b, z), point(c, z), direction, 0.23);
    }
  }
  // The longer side panels flare into ridges, while the flag and foot stay crisp.
  outline.forEach((corner, i) => {
    const j = (i + 1) % outline.length;
    const a = point(i, oneDepth), b = point(j, oneDepth);
    const c = point(j, -oneDepth), d = point(i, -oneDepth);
    if (i < 4) {
      const next = outline[j];
      const outward = new Vector3(corner.y - next.y, next.x - corner.x, 0).normalize();
      raisePanel(a, b, c, outward, 0.14);
      raisePanel(c, d, a, outward, 0.14);
    } else {
      column.push([a, b, c], [c, d, a]);
    }
  });

  // Keep corresponding panels in the same vertical and angular neighborhoods.
  const rank = tri => {
    const p = centroid(tri);
    return Math.round(p.y * 3) * tau + Math.atan2(p.z, p.x);
  };
  for (const form of [halo, crystal, column]) form.sort((a, b) => rank(a) - rank(b));

  // Pattern coordinates are barycentric, so all the engraving follows the morph.
  const paths = [];
  function segment(a, b, brightness) {
    paths.push({ weights: a, brightness }, { weights: b, brightness });
  }
  const corners = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  function mark(side, t, inset) {
    return corners[side].map((weight, i) => lerp(lerp(weight, corners[(side + 1) % 3][i], t), 1 / 3, inset));
  }
  for (let side = 0; side < 3; side++) {
    segment(corners[side], corners[(side + 1) % 3], 0.91);
    segment(mark(side, 0, 0.08), mark(side, 1, 0.08), 0.5);
    segment(mark(side, 0, 0.12), mark(side, 0.5, 0.87), 0.83);
    for (let row = 0; row < 6; row++) {
      const inset = 0.16 + row * 0.113;
      // Alternating chevrons leave open channels between the ribs.
      for (let tooth = 0; tooth < 4; tooth++) {
        const t = 0.06 + tooth * 0.23 + (row % 2) * 0.041;
        segment(mark(side, t, inset), mark(side, t + 0.075, inset + 0.052), 0.48);
        segment(mark(side, t + 0.075, inset + 0.052), mark(side, t + 0.15, inset), 0.48);
      }
    }
    segment(mark(side, 0, 0.79), mark(side, 1, 0.79), 0.7);
  }

  function buffer(count) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("aEnergy", new THREE.BufferAttribute(new Float32Array(count), 1).setUsage(THREE.DynamicDrawUsage));
    return geometry;
  }

  const filament = buffer(crystal.length * paths.length);
  const projection = buffer(crystal.length * paths.length);
  const particles = buffer(520);
  const emitters = buffer(5);
  const gold = new Color(0xffa63c), pink = new Color(0xfa389b), violet = new Color(0x9c91ff);
  const softWhite = new Color(0xffdfbd);
  const floorY = -1.96;
  function material(points, opacity, bloom = false) {
    return new THREE.ShaderMaterial({
      uniforms: {
        low: { value: gold.clone() }, high: { value: pink.clone() },
        opacity: { value: opacity }, time: { value: 0 }, pixels: { value: 1 },
      },
      vertexShader: `
        uniform float pixels;
        attribute float aEnergy;
        varying float intensity;
        varying vec3 location;
        void main() {
          intensity = aEnergy;
          location = position;
          vec4 view = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * view;
          gl_PointSize = pixels * (${bloom ? "72. + 92." : "1.5 + 4.5"} * aEnergy) * 8. / max(4., -view.z);
        }
      `,
      fragmentShader: `
        uniform vec3 low, high;
        uniform float opacity, time;
        varying float intensity;
        varying vec3 location;
        void main() {
          float band = smoothstep(-1.55, 1.65, location.y + location.x * .57);
          float pulse = pow(.5 + .5 * sin(location.y * 7. - location.x * 4. - time * 2.4), 13.);
          vec3 ink = mix(low, high, band);
          ink = mix(ink, vec3(1., .83, .71), pulse * .56);
          float alpha = intensity * opacity;
          ${points ? "float r = length(gl_PointCoord - .5) * 2.; alpha *= exp(-5. * r * r) * (1. - smoothstep(.78, 1., r));" : ""}
          gl_FragColor = vec4(ink, alpha);
          #include <colorspace_fragment>
        }
      `,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
  }
  const strands = material(false, 0.91);
  const cast = material(false, 0.43);
  const nodes = material(true, 0.92);
  const bloom = material(true, 0.23, true);

  function attach(parent, object) {
    object.frustumCulled = false;
    parent.add(object);
  }
  attach(sculpture, new THREE.LineSegments(filament, strands));
  attach(root, new THREE.LineSegments(projection, cast));
  attach(sculpture, new THREE.Points(particles, nodes));
  attach(sculpture, new THREE.Points(emitters, bloom));

  const groundGeometry = new THREE.PlaneGeometry(10, 10);
  const groundLight = new THREE.ShaderMaterial({
    uniforms: { tint: { value: gold.clone() }, power: { value: 0 } },
    vertexShader: `
      varying vec2 st;
      void main() { st = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
    `,
    fragmentShader: `
      uniform vec3 tint;
      uniform float power;
      varying vec2 st;
      void main() {
        float radius = length(st);
        float fade = exp(-18. * radius * radius) * (1. - smoothstep(.31, .5, radius));
        vec2 grid = abs(fract(st * 34. - .5) - .5);
        vec2 crosshair = 1. - smoothstep(vec2(0.), max(vec2(.008), fwidth(st * 34.)), grid);
        gl_FragColor = vec4(tint, fade * power * (.21 + max(crosshair.x, crosshair.y) * .34));
        #include <colorspace_fragment>
      }
    `,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const floor = new THREE.Mesh(groundGeometry, groundLight);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, floorY - 0.015, -0.32);
  root.add(floor);

  const values = [new Vector3(), new Vector3(), new Vector3()];
  const center = new Vector3(), vertex = new Vector3(), world = new Vector3();
  const emitter = new Vector3(0.04, 0.22, 0);
  const motion = crystal.map((face, i) => ({
    axis: face[1].clone().sub(face[0]).normalize(),
    direction: centroid(face).normalize(),
    delay: (i % 11) * 0.003,
  }));
  let clock = 0, scroll = 0, px = 0, py = 0;

  function update(target, dt, width, height, x, y, reduced, pixelRatio = 1) {
    scroll = reduced ? target : damp(scroll, target, 8, dt);
    if (!reduced) clock += dt;
    px = reduced ? 0 : damp(px, x, 3, dt);
    py = reduced ? 0 : damp(py, y, 3, dt);
    const p = reduced ? (scroll < 1 / 3 ? 0 : scroll < 2 / 3 ? 0.53 : 1) : scroll;
    const open = smoothstep(p, 0.30, 0.49);
    const resolve = smoothstep(p, 0.66, 0.94);
    const middle = open * (1 - resolve);
    const pulse = 0.5 + 0.5 * Math.sin(clock * 1.8);
    const scale = Math.min(width / 5.3, height / 5.05);
    root.scale.setScalar(scale);
    root.position.y = scale * 0.13;
    sculpture.rotation.set(-0.09 + py * 0.15 + middle * 0.20, -0.29 + px * 0.29 + middle * (0.38 * Math.sin(clock * 0.47) + (p - 0.5) * 1.55), -0.12 + 0.17 * resolve);
    sculpture.updateMatrix();

    const blush = 0.72 + middle * 0.21;
    for (const shader of [strands, cast, nodes, bloom]) {
      shader.uniforms.low.value.copy(gold).lerp(pink, 0.29 + middle * 0.16);
      shader.uniforms.high.value.copy(softWhite).lerp(pink, blush).lerp(violet, resolve * 0.26);
      shader.uniforms.time.value = clock;
      shader.uniforms.pixels.value = Math.min(pixelRatio, 2);
    }
    groundLight.uniforms.tint.value.copy(gold).lerp(pink, 0.56 + middle * 0.22).lerp(violet, resolve * 0.21);
    groundLight.uniforms.power.value = 0.24 + 0.21 * middle + 0.11 * pulse;

    const wire = filament.getAttribute("position"), energy = filament.getAttribute("aEnergy");
    const footprint = projection.getAttribute("position"), reflected = projection.getAttribute("aEnergy");
    for (let i = 0; i < crystal.length; i++) {
      const { axis, direction, delay } = motion[i];
      const unfold = smoothstep(p - delay, 0.30, 0.49);
      const assemble = smoothstep(p - delay, 0.66, 0.94);
      const separation = 0.63 * Math.sin(Math.PI * unfold) + 0.79 * Math.sin(Math.PI * assemble);
      center.set(0, 0, 0);
      values.forEach((v, j) => {
        v.copy(halo[i][j]).lerp(crystal[i][j], unfold).lerp(column[i][j], assemble);
        center.addScaledVector(v, 1 / 3);
      });
      values.forEach(v => v.sub(center).applyAxisAngle(axis, separation * (i % 2 ? 1 : -1)).add(center).addScaledVector(direction, separation));
      for (let j = 0; j < paths.length; j += 2) {
        const index = i * paths.length + j;
        let visibility = 1;
        for (let end = 0; end < 2; end++) {
          const { weights, brightness } = paths[j + end];
          vertex.set(0, 0, 0);
          for (let k = 0; k < 3; k++) vertex.addScaledVector(values[k], weights[k]);
          wire.setXYZ(index + end, vertex.x, vertex.y, vertex.z);
          energy.setX(index + end, brightness * (0.76 + 0.24 * pulse));
          world.copy(vertex).applyMatrix4(sculpture.matrix);
          const distance = (floorY - emitter.y) / Math.min(-0.015, world.y - emitter.y);
          const reach = Math.min(distance, 3.9);
          visibility = Math.min(visibility, 1 - smoothstep(distance, 2.6, 3.85));
          footprint.setXYZ(index + end, lerp(emitter.x, world.x, reach), floorY, lerp(emitter.z, world.z, reach));
        }
        const strength = visibility * paths[j].brightness * (0.79 + middle * 0.21);
        reflected.setX(index, strength);
        reflected.setX(index + 1, strength);
      }
    }

    const dust = particles.getAttribute("position"), spark = particles.getAttribute("aEnergy");
    for (let i = 0; i < dust.count; i++) {
      const angle = i * 2.399963 + clock * 0.29;
      const fraction = (i * 73 % 521) / 521;
      const orbit = 1.12 + fraction * 0.25;
      const depth = (fraction - 0.5) * 0.72;
      vertex.set(Math.cos(angle) * orbit, Math.sin(angle) * orbit * 1.36, depth);
      const core = 0.13 + fraction ** 2 * 1.19;
      world.set(Math.cos(angle) * core, Math.sin(i * 17.41) * core, Math.sin(angle) * core);
      vertex.lerp(world, open);
      world.set(1.48 * Math.cos(angle), 0.49 * Math.sin(angle) + 0.39 * Math.cos(angle) - 0.21, 0.93 * Math.sin(angle));
      vertex.lerp(world, resolve);
      dust.setXYZ(i, vertex.x, vertex.y, vertex.z);
      spark.setX(i, (i % 9 === 0 ? 0.92 : 0.42) * (0.7 + 0.3 * Math.sin(i * 9.2 + clock)));
    }
    const lamps = emitters.getAttribute("position"), lampEnergy = emitters.getAttribute("aEnergy");
    for (let i = 0; i < lamps.count; i++) {
      const angle = i * tau / lamps.count + 0.31;
      const level = i / (lamps.count - 1) - 0.5;
      vertex.set(0.96 * Math.cos(angle), 1.29 * Math.sin(angle), 0.11);
      world.set(0.28 * Math.cos(angle), 0.55 * level, 0.17 * Math.sin(angle));
      vertex.lerp(world, open);
      world.set(0.23, level * 3.05, 0.24);
      vertex.lerp(world, resolve);
      lamps.setXYZ(i, vertex.x, vertex.y, vertex.z);
      lampEnergy.setX(i, 0.53 + 0.11 * middle + 0.16 * pulse);
    }
    for (const attribute of [wire, energy, footprint, reflected, dust, spark, lamps, lampEnergy]) attribute.needsUpdate = true;
  }

  function dispose() {
    for (const resource of [filament, projection, particles, emitters, strands, cast, nodes, bloom, groundGeometry, groundLight]) resource.dispose();
  }

  return { root, update, dispose };
}

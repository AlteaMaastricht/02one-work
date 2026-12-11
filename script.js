(() => {
  "use strict";

  const year = document.querySelector("[data-current-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  const story = document.querySelector("#process");
  if (!story) return;

  const track = story.querySelector("#story-track");
  const visual = story.querySelector(".story-visual-sticky");
  const nodeLayer = story.querySelector("#story-nodes");
  const ringPath = story.querySelector("#story-ring-path");
  const networkPath = story.querySelector("#story-network-path");
  const onePath = story.querySelector("#story-one-path");
  const phaseLabel = story.querySelector("#story-phase");
  const percentLabel = story.querySelector("#story-percent");
  const progressFill = story.querySelector("#story-progress-fill");
  const steps = Array.from(story.querySelectorAll("[data-story-step]"));

  if (!track || !visual || !nodeLayer || !ringPath || !networkPath || !onePath) return;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const NODE_COUNT = 72;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const mix = (a, b, amount) => a + (b - a) * amount;
  const smoothstep = (edge0, edge1, value) => {
    const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const makeCircle = (cx, cy) => ({ x: cx, y: cy });

  const zeroPoints = Array.from({ length: NODE_COUNT }, (_, index) => {
    const angle = (index / NODE_COUNT) * Math.PI * 2 - Math.PI / 2;
    return makeCircle(500 + Math.cos(angle) * 145, 330 + Math.sin(angle) * 210);
  });

  const scatterPoints = Array.from({ length: NODE_COUNT }, (_, index) => {
    const angle = (index / NODE_COUNT) * Math.PI * 2 - Math.PI / 2;
    const spread = 205 + ((index * 37) % 115);
    const wobbleX = Math.sin(index * 2.17) * 54;
    const wobbleY = Math.cos(index * 1.73) * 45;
    return makeCircle(
      clamp(500 + Math.cos(angle) * spread + wobbleX, 75, 925),
      clamp(330 + Math.sin(angle) * (spread * 0.72) + wobbleY, 75, 585)
    );
  });

  const columns = 9;
  const rows = 8;
  const networkPoints = Array.from({ length: NODE_COUNT }, (_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    return makeCircle(
      190 + column * 77.5 + Math.sin(index * 1.91) * 8,
      128 + row * 60 + Math.cos(index * 1.37) * 7
    );
  });

  const samplePolyline = (vertices, count) => {
    const lengths = [];
    let totalLength = 0;
    for (let index = 0; index < vertices.length - 1; index += 1) {
      const dx = vertices[index + 1].x - vertices[index].x;
      const dy = vertices[index + 1].y - vertices[index].y;
      const length = Math.hypot(dx, dy);
      lengths.push(length);
      totalLength += length;
    }
    return Array.from({ length: count }, (_, index) => {
      let remaining = (index / (count - 1)) * totalLength;
      for (let segment = 0; segment < lengths.length; segment += 1) {
        if (remaining <= lengths[segment] || segment === lengths.length - 1) {
          const amount = lengths[segment] ? remaining / lengths[segment] : 0;
          return makeCircle(
            mix(vertices[segment].x, vertices[segment + 1].x, amount),
            mix(vertices[segment].y, vertices[segment + 1].y, amount)
          );
        }
        remaining -= lengths[segment];
      }
      return vertices[vertices.length - 1];
    });
  };

  const onePoints = samplePolyline([
    makeCircle(410, 205),
    makeCircle(525, 105),
    makeCircle(610, 190),
    makeCircle(610, 520),
    makeCircle(390, 520)
  ], NODE_COUNT);

  const ringEdges = Array.from({ length: NODE_COUNT }, (_, index) => [index, (index + 1) % NODE_COUNT]);
  const networkEdges = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const index = row * columns + column;
      if (column < columns - 1) networkEdges.push([index, index + 1]);
      if (row < rows - 1) networkEdges.push([index, index + columns]);
      if (row < rows - 1 && column < columns - 1 && (row + column) % 2 === 0) {
        networkEdges.push([index, index + columns + 1]);
      }
      if (row < rows - 1 && column > 0 && (row + column) % 4 === 0) {
        networkEdges.push([index, index + columns - 1]);
      }
    }
  }
  const oneEdges = Array.from({ length: NODE_COUNT - 1 }, (_, index) => [index, index + 1]);

  const circles = Array.from({ length: NODE_COUNT }, (_, index) => {
    const circle = document.createElementNS(SVG_NS, "circle");
    circle.setAttribute("r", index % 9 === 0 ? "4.5" : "2.7");
    circle.setAttribute("class", index % 9 === 0 ? "story-node story-node--core" : "story-node");
    return circle;
  });
  nodeLayer.replaceChildren(...circles);

  const pathFor = (points, edges) => edges.map(([from, to]) => {
    const a = points[from];
    const b = points[to];
    return "M" + a.x.toFixed(2) + " " + a.y.toFixed(2) + "L" + b.x.toFixed(2) + " " + b.y.toFixed(2);
  }).join("");

  const stageNames = [
    "01 / THE ORIGIN",
    "02 / DECONSTRUCT",
    "03 / CONNECTED SYSTEM",
    "04 / ONE — THE PRODUCT"
  ];
  let activeStage = -1;

  const setStage = (index) => {
    if (index === activeStage) return;
    activeStage = index;
    if (phaseLabel) phaseLabel.textContent = stageNames[index];
    steps.forEach((step, stepIndex) => {
      const active = stepIndex === index;
      step.classList.toggle("is-active", active);
      if (active) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    });
  };

  let pointerX = 0;
  let pointerY = 0;

  const render = (progress) => {
    let points;
    if (progress < 1 / 3) {
      const amount = smoothstep(0, 1, progress * 3);
      points = zeroPoints.map((point, index) => ({
        x: mix(point.x, scatterPoints[index].x, amount),
        y: mix(point.y, scatterPoints[index].y, amount)
      }));
    } else if (progress < 2 / 3) {
      const amount = smoothstep(0, 1, (progress - 1 / 3) * 3);
      points = scatterPoints.map((point, index) => ({
        x: mix(point.x, networkPoints[index].x, amount),
        y: mix(point.y, networkPoints[index].y, amount)
      }));
    } else {
      const amount = smoothstep(0, 1, (progress - 2 / 3) * 3);
      points = networkPoints.map((point, index) => ({
        x: mix(point.x, onePoints[index].x, amount),
        y: mix(point.y, onePoints[index].y, amount)
      }));
    }

    const parallax = progress > 0.32 ? 0.55 : 0.22;
    points = points.map((point) => ({
      x: point.x + pointerX * parallax,
      y: point.y + pointerY * parallax
    }));

    ringPath.setAttribute("d", pathFor(points, ringEdges));
    networkPath.setAttribute("d", pathFor(points, networkEdges));
    onePath.setAttribute("d", pathFor(points, oneEdges));

    ringPath.setAttribute("opacity", String(1 - smoothstep(0.08, 0.36, progress)));
    networkPath.setAttribute("opacity", String(smoothstep(0.34, 0.58, progress) * (1 - smoothstep(0.7, 0.87, progress))));
    onePath.setAttribute("opacity", String(smoothstep(0.69, 0.96, progress)));

    circles.forEach((circle, index) => {
      circle.setAttribute("cx", points[index].x.toFixed(2));
      circle.setAttribute("cy", points[index].y.toFixed(2));
      if (index % 9 === 0) circle.setAttribute("r", String(4.2 + Math.sin(progress * Math.PI * 2 + index) * 0.8));
    });

    const percent = Math.round(progress * 100);
    if (percentLabel) percentLabel.textContent = String(percent).padStart(2, "0") + "% COMPLETE";
    if (progressFill) progressFill.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    setStage(Math.min(3, Math.floor(Math.min(progress, 0.99999) * 4)));
  };

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let targetProgress = 0;
  let currentProgress = 0;
  let frame = 0;

  const measure = () => {
    if (reducedMotion.matches) {
      targetProgress = 1;
      return;
    }

    if (window.matchMedia("(max-width: 720px)").matches) {
      const rect = visual.getBoundingClientRect();
      const start = window.innerHeight * 0.72;
      const distance = rect.height + window.innerHeight * 0.44;
      targetProgress = clamp((start - rect.top) / distance, 0, 1);
    } else {
      const rect = track.getBoundingClientRect();
      const distance = Math.max(1, rect.height - window.innerHeight * 0.56);
      targetProgress = clamp((window.innerHeight * 0.55 - rect.top) / distance, 0, 1);
    }
  };

  const tick = () => {
    frame = 0;
    if (reducedMotion.matches) {
      currentProgress = 1;
    } else {
      currentProgress += (targetProgress - currentProgress) * 0.14;
      if (Math.abs(targetProgress - currentProgress) < 0.0008) currentProgress = targetProgress;
    }
    render(currentProgress);
    if (!reducedMotion.matches && Math.abs(targetProgress - currentProgress) >= 0.0008) {
      frame = window.requestAnimationFrame(tick);
    }
  };

  const schedule = () => {
    measure();
    if (!frame) frame = window.requestAnimationFrame(tick);
  };

  visual.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const rect = visual.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 10;
    pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 10;
    schedule();
  }, { passive: true });

  visual.addEventListener("pointerleave", () => {
    pointerX = 0;
    pointerY = 0;
    schedule();
  }, { passive: true });

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", schedule);
  }

  story.classList.add("story-enhanced");
  measure();
  if (reducedMotion.matches) {
    currentProgress = 1;
    render(1);
  } else {
    currentProgress = targetProgress;
    render(currentProgress);
    schedule();
  }
})();
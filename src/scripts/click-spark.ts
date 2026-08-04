interface Spark {
  x: number;
  y: number;
  angle: number;
  startTime: number;
  color: string;
}

const SPARK_SIZE = 10;
const SPARK_RADIUS = 15;
const SPARK_COUNT = 8;
const DURATION = 400;
const EXTRA_SCALE = 1;

// ease-out, matching the ClickSpark component's default easing
function ease(t: number) {
  return t * (2 - t);
}

/**
 * Click-spark burst — ported from a React (canvas + useEffect) component
 * into this project's existing vanilla-script pattern, same as cursor.ts.
 * A full-viewport canvas overlay rather than the source's per-element
 * wrapper, since this is meant as a page-wide effect, not scoped to one
 * container. Colour resolves `--ink` (not the original's hardcoded white,
 * which would be nearly invisible against this site's bone background) at
 * the moment of each click, so sparks keep their own colour even if the
 * theme toggles while they're still animating out.
 */
export function initClickSpark() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.querySelector<HTMLCanvasElement>("[data-click-spark-el]");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let sparks: Spark[] = [];
  let resizeTimeout: ReturnType<typeof setTimeout>;

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();

  window.addEventListener("resize", () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(resize, 100);
  });

  window.addEventListener(
    "click",
    (e) => {
      const now = performance.now();
      const color = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim();

      sparks.push(
        ...Array.from({ length: SPARK_COUNT }, (_, i) => ({
          x: e.clientX,
          y: e.clientY,
          angle: (2 * Math.PI * i) / SPARK_COUNT,
          startTime: now,
          color,
        }))
      );
    },
    { passive: true }
  );

  const draw = (timestamp: number) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    sparks = sparks.filter((spark) => {
      const elapsed = timestamp - spark.startTime;
      if (elapsed >= DURATION) return false;

      const progress = elapsed / DURATION;
      const eased = ease(progress);

      const distance = eased * SPARK_RADIUS * EXTRA_SCALE;
      const lineLength = SPARK_SIZE * (1 - eased);

      const x1 = spark.x + distance * Math.cos(spark.angle);
      const y1 = spark.y + distance * Math.sin(spark.angle);
      const x2 = spark.x + (distance + lineLength) * Math.cos(spark.angle);
      const y2 = spark.y + (distance + lineLength) * Math.sin(spark.angle);

      ctx.strokeStyle = spark.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      return true;
    });

    requestAnimationFrame(draw);
  };

  requestAnimationFrame(draw);
}

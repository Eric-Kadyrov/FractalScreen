// FRACTALSCREEN video renderer: the Web Player's own fractal shader (website/app.html, FRAG),
// ported to C so videos can be made without a graphics card.
// Writes raw RGB24 frames to stdout, for ffmpeg.
//
// Build:  gcc -O3 -march=native -ffast-math -fopenmp -o fractal-video fractal-video.c -lm
// Usage:  fractal-video W H TYPE PALETTE T0 SECONDS FPS SPEED [SS]
//   TYPE 0 Mandelbrot dive, 1 Julia drift, 2 Burning ship, 3 Newton bloom
//   PALETTE aurora | ember | ocean | neon
//   Frame f shows animation time T0 + f/FPS*SPEED (SPEED 1 = the Web Player at normal speed).
//   SS = supersampling per axis (1 = like the browser, 2 = 4 samples per pixel, smoother video).
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { float a[3], b[3], c[3], d[3]; } Pal;
static Pal P;

static void pal(float t, float out[3]) {
  for (int i = 0; i < 3; i++) {
    float v = P.a[i] + P.b[i] * cosf(6.28318f * (P.c[i] * t + P.d[i]));
    out[i] = v < 0 ? 0 : v > 1 ? 1 : v;
  }
}
static float smoothstepf(float e0, float e1, float x) {
  float t = (x - e0) / (e1 - e0); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t);
}

// One sample of the shader at uv (already centred and scaled by min(w,h)), time t.
static void shade(int type, float ux, float uy, float t, float col[3]) {
  col[0] = col[1] = col[2] = 0;
  if (type == 0) {
    float ph = .5f - .5f * cosf(t * .05f);
    float sc = 3.2f * powf(1.5e-4f, ph);
    float ca = cosf(t * .03f), sa = sinf(t * .03f);
    // GLSL mat2(c,-s,s,c) * v  (column-major): x' = c*x + s*y, y' = -s*x + c*y
    float rx = ca * ux + sa * uy, ry = -sa * ux + ca * uy;
    float cx = -.743643887f + rx * sc, cy = .131825904f + ry * sc;
    float zx = 0, zy = 0, n = 0; int esc = 0;
    for (int i = 0; i < 500; i++) {
      float nx = zx * zx - zy * zy + cx; zy = 2 * zx * zy + cy; zx = nx;
      if (zx * zx + zy * zy > 256) { esc = 1; break; } n += 1;
    }
    if (esc) { float sn = n - log2f(log2f(zx * zx + zy * zy)) + 4; pal(.025f * sn + t * .04f, col); }
  } else if (type == 1) {
    float cx = .7885f * cosf(t * .12f), cy = .7885f * sinf(t * .12f);
    float ca = cosf(t * .02f), sa = sinf(t * .02f);
    float zx = (ca * ux + sa * uy) * 2.6f, zy = (-sa * ux + ca * uy) * 2.6f, n = 0; int esc = 0;
    for (int i = 0; i < 300; i++) {
      float nx = zx * zx - zy * zy + cx; zy = 2 * zx * zy + cy; zx = nx;
      if (zx * zx + zy * zy > 256) { esc = 1; break; } n += 1;
    }
    if (esc) { float sn = n - log2f(log2f(zx * zx + zy * zy)) + 4; pal(.035f * sn + t * .05f, col); }
    else { pal(t * .05f + .5f, col); col[0] *= .12f; col[1] *= .12f; col[2] *= .12f; }
  } else if (type == 2) {
    float ph = .5f - .5f * cosf(t * .06f);
    float sc = 3.4f * powf(.025f, ph);
    float m = smoothstepf(0, .35f, ph);
    float ctx = -.45f + (-1.7615f + .45f) * m, cty = -.5f + (-.0280f + .5f) * m;
    float cx = ctx + ux * sc, cy = cty - uy * sc;
    float zx = 0, zy = 0, n = 0; int esc = 0;
    for (int i = 0; i < 300; i++) {
      zx = fabsf(zx); zy = fabsf(zy);
      float nx = zx * zx - zy * zy + cx; zy = 2 * zx * zy + cy; zx = nx;
      if (zx * zx + zy * zy > 256) { esc = 1; break; } n += 1;
    }
    if (esc) { float sn = n - log2f(log2f(zx * zx + zy * zy)) + 4; pal(.03f * sn + t * .04f, col); }
  } else {
    float zoom = 1.6f + .9f * sinf(t * .07f);
    float ca = cosf(t * .04f), sa = sinf(t * .04f);
    float zx = (ca * ux + sa * uy) * zoom * 2, zy = (-sa * ux + ca * uy) * zoom * 2;
    float a = 1 + .45f * sinf(t * .18f), n = 0;
    for (int i = 0; i < 64; i++) {
      float z2x = zx * zx - zy * zy, z2y = 2 * zx * zy;
      float fx = z2x * zx - z2y * zy - 1, fy = z2x * zy + z2y * zx;
      if (fx * fx + fy * fy < 1e-6f) break;
      float bx = 3 * z2x, by = 3 * z2y, dd = bx * bx + by * by;
      float qx = (fx * bx + fy * by) / dd, qy = (fy * bx - fx * by) / dd;
      zx -= a * qx; zy -= a * qy; n += 1;
    }
    float ang = atan2f(zy, zx);
    float r = ang / 2.0944f + .5f; r = r - 3 * floorf(r / 3);  // GLSL mod
    float root = floorf(r);
    float sh = powf(1 - n / 64, 2.2f);
    pal(root / 3 + n * .025f + t * .03f, col);
    for (int i = 0; i < 3; i++) col[i] *= (.25f + .85f * sh);
  }
  float v = 1 - .35f * (ux * ux + uy * uy);
  for (int i = 0; i < 3; i++) col[i] = powf(col[i] < 0 ? 0 : col[i], .95f) * v;
}

int main(int argc, char **argv) {
  if (argc < 9) { fprintf(stderr, "usage: W H TYPE PALETTE T0 SECONDS FPS SPEED [SS]\n"); return 1; }
  int W = atoi(argv[1]), H = atoi(argv[2]), type = atoi(argv[3]);
  const char *pn = argv[4];
  float t0 = atof(argv[5]), secs = atof(argv[6]), fps = atof(argv[7]), speed = atof(argv[8]);
  int ss = argc > 9 ? atoi(argv[9]) : 1;
  Pal pals[4] = {
    {{.5f, .5f, .5f}, {.5f, .5f, .5f}, {1, 1, 1}, {0, .33f, .67f}},     // aurora
    {{.5f, .5f, .5f}, {.5f, .5f, .5f}, {1, 1, .5f}, {.8f, .9f, .3f}},   // ember
    {{.5f, .5f, .5f}, {.5f, .5f, .5f}, {1, .7f, .4f}, {0, .15f, .2f}},  // ocean
    {{.8f, .5f, .4f}, {.2f, .4f, .2f}, {2, 1, 1}, {0, .25f, .25f}}};    // neon
  P = !strcmp(pn, "ember") ? pals[1] : !strcmp(pn, "ocean") ? pals[2] : !strcmp(pn, "neon") ? pals[3] : pals[0];
  int frames = (int)lroundf(secs * fps);
  unsigned char *buf = malloc((size_t)W * H * 3);
  float mn = (float)(W < H ? W : H);
  for (int f = 0; f < frames; f++) {
    float t = t0 + f / fps * speed;
    #pragma omp parallel for schedule(dynamic, 4)
    for (int y = 0; y < H; y++) {
      for (int x = 0; x < W; x++) {
        float acc[3] = {0, 0, 0}, c[3];
        for (int sy = 0; sy < ss; sy++) for (int sx = 0; sx < ss; sx++) {
          // gl_FragCoord has y up; row 0 of the output is the top of the picture
          float fx = x + (sx + .5f) / ss, fy = (H - y - 1) + (sy + .5f) / ss;
          shade(type, (fx - .5f * W) / mn, (fy - .5f * H) / mn, t, c);
          acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2];
        }
        unsigned char *o = buf + ((size_t)y * W + x) * 3;
        for (int i = 0; i < 3; i++) { float v = acc[i] / (ss * ss); o[i] = (unsigned char)(v <= 0 ? 0 : v >= 1 ? 255 : v * 255 + .5f); }
      }
    }
    fwrite(buf, 1, (size_t)W * H * 3, stdout);
  }
  free(buf);
  return 0;
}

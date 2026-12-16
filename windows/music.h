/* FRACTALSCREEN background music for Windows.
 * One calm track (music.mp3, built into the .scr as resource IDR_MUSIC) played on a seamless, endless loop
 * for as long as the fractals run. The same track and loop as the Web Player's fractalscreen-music.mp3.
 * The file holds the loop plus half a second of wrap-around audio at each end, so the loop window
 * (MU_LOOP_START .. MU_LOOP_START + MU_LOOP_LEN) joins up without a gap or click.
 * Decoded once with minimp3 (public domain), played through waveOut, so the Windows volume
 * (and the app's slider in the volume mixer) controls it.
 *
 *   music_start();   // fades in over 3 seconds
 *   music_stop();    // quick fade out, then closes the audio device
 */
#ifndef FRACTALSCREEN_MUSIC_H
#define FRACTALSCREEN_MUSIC_H

#include <windows.h>
#include <mmsystem.h>
#include <string.h>
#include <stdlib.h>

#define MINIMP3_IMPLEMENTATION
#define MINIMP3_ONLY_MP3
#include "minimp3.h"

#ifndef IDR_MUSIC
#define IDR_MUSIC 101
#endif

#define MU_SR         44100
#define MU_FRAMES     4096            /* ~93 ms per buffer */
#define MU_NBUF       4
#define MU_LOOP_START (MU_SR / 2)     /* 0.5 s of wrap-around audio before the loop */
#define MU_LOOP_LEN   2557199L        /* 57.986 s: the loop, aligned to whole bars */

static short *mu_pcm;                 /* decoded stereo track, kept for the life of the process */
static long   mu_len;                 /* frames in mu_pcm */
static volatile LONG mu_ready;        /* 1 = decoded, -1 = failed */

static struct {
  HWAVEOUT wo; WAVEHDR hdr[MU_NBUF]; short buf[MU_NBUF][MU_FRAMES * 2];
  HANDLE evt, thread; volatile LONG run, fadeOut;
  long pos; float gain;
} mu;

/* Decode the built-in MP3 once. Returns 1 when the track is ready to play. */
static int mu_decode(void) {
  if (mu_ready) return mu_ready > 0;
  HRSRC r = FindResourceW(NULL, MAKEINTRESOURCEW(IDR_MUSIC), (LPCWSTR)RT_RCDATA);
  HGLOBAL g = r ? LoadResource(NULL, r) : NULL;
  const unsigned char *mp3 = g ? (const unsigned char *)LockResource(g) : NULL;
  int left = r ? (int)SizeofResource(NULL, r) : 0;
  if (!mp3 || left <= 0) { mu_ready = -1; return 0; }

  static mp3dec_t dec; mp3dec_init(&dec);
  long cap = MU_LOOP_LEN + 2L * MU_SR, n = 0;
  short *pcm = (short *)malloc((size_t)cap * 2 * sizeof(short));
  mp3d_sample_t frame[MINIMP3_MAX_SAMPLES_PER_FRAME];
  mp3dec_frame_info_t info;
  while (pcm && left > 0) {
    int got = mp3dec_decode_frame(&dec, mp3, left, frame, &info);
    if (info.frame_bytes <= 0) break;
    mp3 += info.frame_bytes; left -= info.frame_bytes;
    if (got <= 0) continue;
    if (info.hz != MU_SR) { free(pcm); pcm = NULL; break; }
    if (n + got > cap) { cap = (n + got) * 2; short *p = (short *)realloc(pcm, (size_t)cap * 2 * sizeof(short)); if (!p) { free(pcm); pcm = NULL; break; } pcm = p; }
    for (int i = 0; i < got; i++) {
      pcm[(n + i) * 2]     = frame[i * info.channels];
      pcm[(n + i) * 2 + 1] = frame[i * info.channels + (info.channels > 1 ? 1 : 0)];
    }
    n += got;
  }
  if (!pcm || n < MU_LOOP_START + MU_LOOP_LEN) { free(pcm); mu_ready = -1; return 0; }
  mu_pcm = pcm; mu_len = n; mu_ready = 1;
  return 1;
}

static void mu_render(short *out, int frames) {
  const float up = 1.0f / (3.0f * MU_SR), down = 1.0f / (0.2f * MU_SR);
  int fading = InterlockedCompareExchange(&mu.fadeOut, 1, 1);
  for (int i = 0; i < frames; i++) {
    if (fading) { mu.gain -= down; if (mu.gain < 0) mu.gain = 0; }
    else if (mu.gain < 1.0f) { mu.gain += up; if (mu.gain > 1.0f) mu.gain = 1.0f; }
    if (mu_ready > 0) {
      out[i * 2]     = (short)(mu_pcm[mu.pos * 2] * mu.gain);
      out[i * 2 + 1] = (short)(mu_pcm[mu.pos * 2 + 1] * mu.gain);
      if (++mu.pos >= MU_LOOP_START + MU_LOOP_LEN) mu.pos -= MU_LOOP_LEN;   /* seamless wrap */
    } else { out[i * 2] = out[i * 2 + 1] = 0; }
  }
}

static DWORD WINAPI mu_thread(LPVOID unused) {
  (void)unused;
  SetThreadPriority(GetCurrentThread(), THREAD_PRIORITY_ABOVE_NORMAL);
  mu_decode();                                   /* first time only: about a tenth of a second */
  mu.pos = MU_LOOP_START; mu.gain = 0;
  for (int i = 0; i < MU_NBUF; i++) { mu_render(mu.buf[i], MU_FRAMES); waveOutWrite(mu.wo, &mu.hdr[i], sizeof(WAVEHDR)); }
  while (InterlockedCompareExchange(&mu.run, 1, 1)) {
    WaitForSingleObject(mu.evt, 250);
    for (int i = 0; i < MU_NBUF; i++)
      if (mu.hdr[i].dwFlags & WHDR_DONE) { mu_render(mu.buf[i], MU_FRAMES); waveOutWrite(mu.wo, &mu.hdr[i], sizeof(WAVEHDR)); }
  }
  return 0;
}

static void music_start(void) {
  if (mu.thread || mu_ready < 0) return;
  memset(&mu, 0, sizeof(mu));
  WAVEFORMATEX wf; memset(&wf, 0, sizeof(wf));
  wf.wFormatTag = WAVE_FORMAT_PCM; wf.nChannels = 2; wf.nSamplesPerSec = MU_SR; wf.wBitsPerSample = 16;
  wf.nBlockAlign = 4; wf.nAvgBytesPerSec = MU_SR * 4;
  mu.evt = CreateEventW(NULL, FALSE, FALSE, NULL);
  if (!mu.evt || waveOutOpen(&mu.wo, WAVE_MAPPER, &wf, (DWORD_PTR)mu.evt, 0, CALLBACK_EVENT) != MMSYSERR_NOERROR) {
    if (mu.evt) CloseHandle(mu.evt);
    mu.wo = NULL; mu.evt = NULL; return;
  }
  for (int i = 0; i < MU_NBUF; i++) {
    mu.hdr[i].lpData = (LPSTR)mu.buf[i]; mu.hdr[i].dwBufferLength = MU_FRAMES * 4;
    waveOutPrepareHeader(mu.wo, &mu.hdr[i], sizeof(WAVEHDR));
  }
  mu.run = 1;
  mu.thread = CreateThread(NULL, 0, mu_thread, NULL, 0, NULL);
}

static void music_stop(void) {
  if (!mu.thread) return;
  InterlockedExchange(&mu.fadeOut, 1);
  Sleep(250);                                    /* let the quick fade-out play */
  InterlockedExchange(&mu.run, 0); SetEvent(mu.evt);
  WaitForSingleObject(mu.thread, 2000); CloseHandle(mu.thread); mu.thread = NULL;
  waveOutReset(mu.wo);
  for (int i = 0; i < MU_NBUF; i++) waveOutUnprepareHeader(mu.wo, &mu.hdr[i], sizeof(WAVEHDR));
  waveOutClose(mu.wo); CloseHandle(mu.evt);
}

#endif

import { PlatformKind } from './types';

export function detectPlatform(): PlatformKind {
  if (typeof window === 'undefined') return 'pc';
  const ua = navigator.userAgent || '';
  const isMobileUa =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isCoarsePointer =
    window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = navigator.maxTouchPoints > 0;
  if (isMobileUa || (isCoarsePointer && hasTouch && window.innerWidth <= 1024)) {
    return 'mobile';
  }
  return 'pc';
}

export function isPortraitViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

export async function enterMobileFullscreenAndLandscape(): Promise<{
  fullscreen: boolean;
  landscapeLocked: boolean;
}> {
  let fullscreen = false;
  let landscapeLocked = false;

  const docEl = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
    mozRequestFullScreen?: () => Promise<void> | void;
  };

  try {
    if (!document.fullscreenElement) {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen({ navigationUI: 'hide' });
        fullscreen = true;
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
        fullscreen = true;
      } else if (docEl.mozRequestFullScreen) {
        await docEl.mozRequestFullScreen();
        fullscreen = true;
      }
    } else {
      fullscreen = true;
    }
  } catch {
    fullscreen = Boolean(document.fullscreenElement);
  }

  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: 'landscape' | 'landscape-primary') => Promise<void>;
    };
    if (orientation && typeof orientation.lock === 'function') {
      try {
        await orientation.lock('landscape');
        landscapeLocked = true;
      } catch {
        await orientation.lock('landscape-primary');
        landscapeLocked = true;
      }
    }
  } catch {
    landscapeLocked = !isPortraitViewport();
  }

  return { fullscreen, landscapeLocked };
}

export async function exitFullscreenSafely(): Promise<void> {
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch {
    // Ignora caso já tenha saído de tela cheia
  }
}

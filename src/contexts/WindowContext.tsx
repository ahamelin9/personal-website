// React
import { useCallback, useLayoutEffect, useMemo, useRef, useState, ReactNode } from 'react';
// Context
import { DesktopWindow, Point, Size, WindowContext } from './useWindows';
import { useSettings } from './useSettings';
import { desktopSpace, frameFor, maximizedFrame } from './frames';
import { planShowApp } from './showApp';
import { frontZ, keepUnder } from './zOrder';
// Apps
import { appInfo, type AppId, type AppRequest } from '../components/Apps/apps';
import { launchApp } from '../components/Apps/launch';

export const WindowProvider = ({ children }: { children: ReactNode }) => {
  const [windows, setWindows] = useState<DesktopWindow[]>([]);
  const nextId = useRef(1);
  // Numbers each request an app is handed, so the same request twice still counts
  const nextRequest = useRef(1);
  // The windows as last drawn, for showApp to decide from (a state updater must stay pure)
  const latest = useRef(windows);
  useLayoutEffect(() => {
    latest.current = windows;
  }, [windows]);
  // The settings the same way, for the next window to open by
  const { settings } = useSettings();
  const prefs = useRef(settings);
  useLayoutEffect(() => {
    prefs.current = settings;
  }, [settings]);

  const update = useCallback((id: number, change: (w: DesktopWindow) => Partial<DesktopWindow>) => {
    setWindows(prev => prev.map(w => (w.id === id ? { ...w, ...change(w) } : w)));
  }, []);

  const open = useCallback((title: string, content: ReactNode, appId?: AppId) => {
    const id = nextId.current++;
    // About This Mac and Force Quit are small by nature, so the choice of size is for the apps
    const { windowSize, windowMaximized, dockHide } = prefs.current, chosen = !!appId && appInfo(appId).inDock;
    const space = desktopSpace(dockHide), frame = frameFor(chosen ? windowSize : 'small', space), maximized = chosen && windowMaximized;
    setWindows(prev => keepUnder([
      ...prev,
      { id, appId, title, content, minimized: false, maximized, zIndex: frontZ(prev), ...(maximized ? { ...maximizedFrame(space), restoreFrame: frame } : frame) }
    ]));
  }, []);

  const openWindow = useCallback((title: string, content: ReactNode) => open(title, content), [open]);

  const openApp = useCallback((appId: AppId, request?: AppRequest) => {
    open(appInfo(appId).title, launchApp(appId, request, request && nextRequest.current++), appId);
  }, [open]);

  const showApp = useCallback((appId: AppId, request?: AppRequest) => {
    const plan = planShowApp(latest.current, appId);
    if (plan.kind === 'open') {
      openApp(appId, request);
      return;
    }
    if (plan.inFront && !request) return;
    // A request reaches an open window as new props on the same component,
    // which keeps its state (Preferences switches pane, nothing else resets)
    const content = request ? launchApp(appId, request, nextRequest.current++) : null;
    setWindows(prev => {
      const zIndex = plan.inFront ? undefined : frontZ(prev);
      return keepUnder(prev.map(w => (w.id === plan.id
        ? { ...w, minimized: false, ...(zIndex ? { zIndex } : {}), ...(content ? { content } : {}) }
        : w)));
    });
  }, [openApp]);

  const closeWindow = useCallback((id: number) => {
    setWindows(prev => prev.filter(w => w.id !== id));
  }, []);

  const focusWindow = useCallback((id: number) => {
    setWindows(prev => {
      const target = prev.find(w => w.id === id);
      // Already in front: return the same array so nothing re-renders
      if (!target || prev.every(w => w === target || w.zIndex < target.zIndex)) return prev;
      const zIndex = frontZ(prev);
      return keepUnder(prev.map(w => (w.id === id ? { ...w, zIndex } : w)));
    });
  }, []);

  const setWindowFrame = useCallback((id: number, position: Point, size: Size) => {
    update(id, () => ({ position, size }));
  }, [update]);

  // Numbers each minimize, so the Dock keeps its tiles in the order they came in
  const nextMinimize = useRef(1);
  const minimizeWindow = useCallback((id: number) => {
    const order = nextMinimize.current++;
    update(id, w => (w.minimized ? {} : { minimized: true, minimizedAt: order }));
  }, [update]);

  const restoreWindow = useCallback((id: number) => {
    setWindows(prev => {
      const zIndex = frontZ(prev);
      return keepUnder(prev.map(w => (w.id === id ? { ...w, minimized: false, zIndex } : w)));
    });
  }, []);

  const maximizeWindow = useCallback((id: number, position: Point, size: Size) => {
    update(id, w => ({
      maximized: true,
      restoreFrame: w.maximized ? w.restoreFrame : { position: w.position, size: w.size },
      position,
      size
    }));
  }, [update]);

  const unmaximizeWindow = useCallback((id: number) => {
    update(id, w => ({
      maximized: false,
      restoreFrame: undefined,
      ...(w.restoreFrame ?? frameFor(prefs.current.windowSize, desktopSpace(prefs.current.dockHide)))
    }));
  }, [update]);

  const value = useMemo(() => ({
    windows,
    openWindow,
    openApp,
    showApp,
    closeWindow,
    focusWindow,
    setWindowFrame,
    minimizeWindow,
    restoreWindow,
    maximizeWindow,
    unmaximizeWindow
  }), [windows, openWindow, openApp, showApp, closeWindow, focusWindow, setWindowFrame, minimizeWindow, restoreWindow, maximizeWindow, unmaximizeWindow]);

  return <WindowContext.Provider value={value}>{children}</WindowContext.Provider>;
};

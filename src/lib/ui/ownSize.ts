/**
 * For `{@attach ownSize(...)}`: reports an element's inner size, now and
 * whenever it changes.
 *
 * Like `bind:clientWidth`, except that it watches from the window the element
 * is drawn in. Svelte's binding always watches from the tab's, which reports
 * nothing while the tab is hidden behind the floating Scene.
 */
export function ownSize(onsize: (width: number, height: number) => void) {
  return (element: HTMLElement) => {
    const view = element.ownerDocument.defaultView ?? window;
    const report = () => onsize(element.clientWidth, element.clientHeight);
    report();
    const observer = new view.ResizeObserver(report);
    observer.observe(element);
    return () => observer.disconnect();
  };
}

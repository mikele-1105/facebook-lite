// Facebook's page timing sender binds sendBeacon while the HTML is still loading.
// Check the marker's presence only. Never read its contents or the beacon payload.
function timingBeaconFilter() {
  let restore;
  let blocked = 0;

  function matches(target, body) {
    if (!prefs.enabled || !prefs.telemetry || typeof target !== 'string' ||
        !(body instanceof Blob) || body.type !== 'application/x-www-form-urlencoded') return false;
    const endpoint = new URL(target, document.baseURI);
    return endpoint.origin === location.origin && endpoint.pathname === '/ajax/qm/' &&
      !endpoint.username && !endpoint.password && onFeed(new URL(location.href)) &&
      !!document.getElementById('__eqmc') && !document.querySelector('input[type=password]');
  }

  function sync(home) {
    if (!home || !prefs.enabled || !prefs.telemetry) {
      restore?.();
      restore = null;
      return;
    }
    if (restore) return;
    const send = navigator.sendBeacon;
    const previous = Object.getOwnPropertyDescriptor(navigator, 'sendBeacon');
    if (typeof send !== 'function' || (previous && (!previous.configurable || !('value' in previous)))) return;
    function sendBeacon(target, body) {
      try {
        if (this === navigator && matches(target,body)) {
          blocked++;
          return true;
        }
      } catch {
        // Preserve native argument validation and behavior for unknown calls.
      }
      return Reflect.apply(send,this,arguments);
    }
    try {
      Object.defineProperty(navigator,'sendBeacon',{
        configurable:true, writable:true, enumerable:previous?.enumerable ?? false, value:sendBeacon
      });
    } catch { return; }
    restore = () => {
      const installed = Object.getOwnPropertyDescriptor(navigator,'sendBeacon');
      if (installed?.value !== sendBeacon || !installed.configurable) return;
      if (previous) Reflect.defineProperty(navigator,'sendBeacon',previous);
      else Reflect.deleteProperty(navigator,'sendBeacon');
    };
  }
  return {sync, count:()=>blocked};
}

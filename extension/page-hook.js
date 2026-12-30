(function hookPageNotifications() {
  if (window.__beaconletNotificationHook) return;
  window.__beaconletNotificationHook = true;

  function announce() {
    window.postMessage({ type: "beaconlet-page-notification" }, "*");
  }

  const OriginalNotification = window.Notification;
  if (typeof OriginalNotification === "function") {
    function BeaconletNotification(...args) {
      announce();
      if (new.target) return Reflect.construct(OriginalNotification, args, new.target);
      return OriginalNotification(...args);
    }
    BeaconletNotification.prototype = OriginalNotification.prototype;
    Object.setPrototypeOf(BeaconletNotification, OriginalNotification);
    window.Notification = BeaconletNotification;
  }

  const registration = window.ServiceWorkerRegistration;
  if (registration && registration.prototype && typeof registration.prototype.showNotification === "function") {
    const originalShow = registration.prototype.showNotification;
    registration.prototype.showNotification = function showBeaconletNotification(...args) {
      announce();
      return originalShow.apply(this, args);
    };
  }

  if (navigator.serviceWorker && typeof navigator.serviceWorker.ready?.then === "function") {
    navigator.serviceWorker.ready
      .then((readyRegistration) => {
        if (!readyRegistration || typeof readyRegistration.showNotification !== "function") return;
        if (readyRegistration.__beaconletShowNotification) return;
        readyRegistration.__beaconletShowNotification = true;
        const originalReadyShow = readyRegistration.showNotification.bind(readyRegistration);
        readyRegistration.showNotification = function showReadyNotification(...args) {
          announce();
          return originalReadyShow(...args);
        };
      })
      .catch(() => {});
  }
})();

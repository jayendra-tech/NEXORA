// NEXORA SERVICE WORKER REGISTRATION
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./service-worker.js")
      .then((registration) => {
        console.log(
          "NEXORA Service Worker Registered:",
          registration.scope
        );
      })
      .catch((error) => {
        console.error(
          "Service Worker Registration Failed:",
          error
        );
      });
  });
}
// NEXORA SERVICE WORKER REGISTRATION
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .then(registration => {
        console.log("NEXORA Service Worker Registered:", registration.scope);
      })
      .catch(error => {
        console.error("Service Worker Registration Failed:", error);
      });
  });
}

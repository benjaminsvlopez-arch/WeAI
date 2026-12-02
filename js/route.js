/* WeAI device routing.
   Loaded in <head> on every page, so the right version appears without a flash.
   Each page sets data-view ("desktop" or "mobile") and the matching page to send
   people to. Phones and tablets go to the mobile set; laptops and desktops stay
   on the desktop set.
   Override for testing: add ?view=mobile or ?view=desktop to the URL. */
(function () {
  "use strict";
  var s = document.currentScript;
  if (!s) return;
  var pageView = s.getAttribute("data-view");
  var q = new URLSearchParams(location.search);
  var force = q.get("view");

  var ua = navigator.userAgent || "";
  var touchPhone =
    matchMedia("(pointer: coarse)").matches && Math.min(screen.width, innerWidth || screen.width) < 900;
  var isMobile = /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(ua) || touchPhone;

  if (force === "mobile") isMobile = true;
  if (force === "desktop") isMobile = false;

  var wanted = isMobile ? "mobile" : "desktop";
  var target = isMobile ? s.getAttribute("data-mobile") : s.getAttribute("data-desktop");
  if (!target || wanted === pageView) return;

  // Keep any query string (including ?view=) and hash so the override and anchors survive.
  location.replace(target + location.search + location.hash);
})();

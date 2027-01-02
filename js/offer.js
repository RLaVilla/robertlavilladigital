/* January 2027 offer. Runs in <head>, before first paint, so prices never flash.
   Without JS, or once it ends, the regular price shows. */
if (Date.now() < Date.parse('2027-02-01T00:00:00-08:00')) {
  document.documentElement.classList.add('offer-on');
}

/* Lets the CSS show the lead form one question at a time from the first paint. */
document.documentElement.classList.add('js');

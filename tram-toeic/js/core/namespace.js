(function () {
  "use strict";

  var TramReact = window.TramReact;
  if (!TramReact || !TramReact.React || !TramReact.ReactDOM) {
    throw new Error("TramReact runtime must be loaded before namespace.js");
  }

  var Tram = (window.TramTOEIC = window.TramTOEIC || {});
  Tram.Core = Tram.Core || {};
  Tram.Data = Tram.Data || {};
  Tram.Components = Tram.Components || {};
  Tram.Pages = Tram.Pages || {};

  Tram.UI = {
    React: TramReact.React,
    ReactDOM: TramReact.ReactDOM,
    Fragment: TramReact.React.Fragment,
    h: TramReact.React.createElement
  };
})();

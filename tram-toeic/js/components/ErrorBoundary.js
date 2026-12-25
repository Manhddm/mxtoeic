(function () {
  "use strict";

  var Tram = window.TramTOEIC;
  var React = Tram.UI.React;
  var h = Tram.UI.h;

  function ErrorBoundary(props) {
    React.Component.call(this, props);
    this.state = { hasError: false };
    this.handleGoHome = this.handleGoHome.bind(this);
    this.handleReload = this.handleReload.bind(this);
  }

  ErrorBoundary.prototype = Object.create(React.Component.prototype);
  ErrorBoundary.prototype.constructor = ErrorBoundary;

  ErrorBoundary.getDerivedStateFromError = function () {
    return { hasError: true };
  };

  ErrorBoundary.prototype.componentDidCatch = function (error) {
    if (typeof console !== "undefined" && typeof console.error === "function") {
      console.error("Trạm TOEIC UI error:", error);
    }
  };

  ErrorBoundary.prototype.handleGoHome = function () {
    window.location.hash = "home";
    this.setState({ hasError: false });
  };

  ErrorBoundary.prototype.handleReload = function () {
    window.location.reload();
  };

  ErrorBoundary.prototype.render = function () {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return h(
      "section",
      { className: "error-boundary", role: "alert" },
      h("h2", null, "Đã xảy ra lỗi hiển thị"),
      h(
        "p",
        null,
        "Tiến độ học tập của bạn vẫn được lưu trên thiết bị. Hãy quay về trang tổng quan hoặc tải lại trang."
      ),
      h(
        "div",
        { className: "error-boundary-actions" },
        h(
          "button",
          { type: "button", className: "st-primary", onClick: this.handleGoHome },
          "Về trang chủ"
        ),
        h(
          "button",
          { type: "button", className: "st-outline", onClick: this.handleReload },
          "Tải lại trang"
        )
      )
    );
  };

  Tram.Components.ErrorBoundary = ErrorBoundary;
})();
